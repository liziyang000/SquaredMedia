<?php
// Run in CLI. All fixture rows and indexes live in connection-local temporary tables.
namespace app\common\model {
    class Base {
        public function where($w) { return $this; }
        public function field($f) { return $this; }
        public function find() { return null; }
        public function insert($row) { return true; }
    }
}
namespace think {
    final class Db {
        public static $pdo;
        public static $failure;
        public static function connect() { return self::$pdo; }
        public static $projectionReads = 0;
        public static $missingReads = 0;
        private $table;
        private $conditions = [];
        public function __construct($name) {
            $this->table = 'pfv_fixture_'. strtolower(preg_replace('/([a-z0-9])([A-Z])/', '$1_$2', $name));
        }
        public static function name($name) { return new self($name); }
        public function getTable() { return $this->table; }
        public function where($field, $value = null) {
            if (is_string($field) && $value === null) { $this->conditions[] = $field; }
            elseif (in_array($field,['vod_status','vod_recycle_time'],true)) { $this->conditions[] = $field.'='.(int)$value; }
            else { throw new \LogicException('unexpected fallback field'); }
            return $this;
        }
        public function order($order) {
            if ($order !== 'vod_id ASC') { throw new \LogicException('unexpected fallback ordering'); }
            return $this;
        }
        public function column($field) {
            if ($field !== 'vod_id' || $this->table !== 'pfv_fixture_vod') { throw new \LogicException('unexpected fallback selection'); }
            return self::$pdo->query('SELECT vod_id FROM pfv_fixture_0 WHERE '.implode(' AND ', $this->conditions).' ORDER BY vod_id')->fetchAll(\PDO::FETCH_COLUMN);
        }
        public static function query($sql, $params) {
            $projection = strpos($sql,'pfv_fixture_vod_title_lookup') !== false;
            if ($projection) { self::$projectionReads++; }
            // MySQL requires independent TEMPORARY copies for the original five-way self-join.
            $i=0;
            $sql=preg_replace_callback('/`pfv_fixture_vod`/',function()use(&$i){return '`pfv_fixture_'.$i++.'`';},$sql);
            if ($i !== ($projection ? 1 : 5)) { throw new \LogicException("unexpected table reference count $i"); }
            try {
                $s = self::$pdo->prepare($sql);
                $s->execute($params);
                return $s->fetchAll(\PDO::FETCH_ASSOC);
            } catch (\Throwable $e) {
                self::$failure = $e->getMessage();
                if ($projection && (int)($e->errorInfo[1]??0)===1146) { self::$missingReads++; }
                throw $e;
            }
        }
    }
}
namespace {
    if ($argc !== 4) { fwrite(STDERR, "Usage: php verify-cold-search.php BEFORE_MODEL AFTER_MODEL MACCMS_DATABASE_PHP\n"); exit(2); }
    $config = include $argv[3];
    $db = new PDO('mysql:host=' . $config['hostname'] . ';port=' . ($config['hostport'] ?: 3306) . ';dbname=' . $config['database'] . ';charset=utf8mb4', $config['username'], $config['password'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]);
    \think\Db::$pdo = $db;
    $meta = $db->prepare("SELECT COLUMN_NAME,COLLATION_NAME,CHARACTER_SET_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME IN ('vod_name','vod_en','vod_sub')");
    $meta->execute([$config['prefix'].'vod']);
    $defs = [];
    foreach ($meta->fetchAll(PDO::FETCH_ASSOC) as $row) {
        foreach ($row as $v) { if (!preg_match('/^[a-zA-Z0-9_]+$/D', $v)) { throw new RuntimeException('unexpected column metadata'); } }
        $defs[] = $row['COLUMN_NAME'] . ' varchar(255) character set ' . $row['CHARACTER_SET_NAME'] . ' collate ' . $row['COLLATION_NAME'];
    }
    if (count($defs) !== 3) { throw new RuntimeException('missing production search column metadata'); }
    $rows = [
        [83,'隐藏航线','nightflight','隐藏别名',0,0],
        [31,'港湾','harbor','午夜航线',1,0],
        [13,'午夜航线','nightflight','旧港 别名',1,0],
        [88,'已回收午夜航线','nightflight','旧港 别名',1,9],
        [5,'午夜航线续篇','nightflight2','午夜航线',1,0],
        [28,'普通名','airflight','月下：CAfé',1,0],
        [34,'标点%_测试','other','SM / 4K',1,0],
        [42,'胶片','smfoo','Small Planet',1,0],
        [44,'Kiss Me','kissme','Smile',1,0],
        [45,'The SM Story','film','存档',1,0],
        [46,'轨迹','orbit','',1,0],
        [47,'轨迹二','orbit ','',1,0],
        [48,'轨迹三','ORBIT','',1,0],
        [49,'反斜杠\\路径','alfa','',1,0],
        [50,'配音','doo','',1,0]
    ];
    for ($i = 0; $i < 5; $i++) {
        $t = "pfv_fixture_$i";
        $db->exec("CREATE TEMPORARY TABLE $t (vod_id int NOT NULL PRIMARY KEY, ".implode(',',$defs).", vod_status int NOT NULL, vod_recycle_time int NOT NULL, INDEX idx_pfapi_search_name(vod_name,vod_id), INDEX vod_en(vod_en), INDEX idx_pfapi_search_sub(vod_sub,vod_id)) ENGINE=MyISAM");
        $ins = $db->prepare("INSERT INTO $t(vod_id,vod_name,vod_en,vod_sub,vod_status,vod_recycle_time) VALUES(?,?,?,?,?,?)");
        foreach ($rows as $r) { $ins->execute($r); }
    }
    $db->exec('CREATE TEMPORARY TABLE pfv_fixture_vod_title_lookup (vod_id int NOT NULL PRIMARY KEY, '.implode(',',$defs).') ENGINE=MyISAM ROW_FORMAT=DYNAMIC');
    $db->exec('INSERT INTO pfv_fixture_vod_title_lookup (vod_id,vod_name,vod_en,vod_sub) SELECT vod_id,vod_name,vod_en,vod_sub FROM pfv_fixture_0');
    $runtime=sys_get_temp_dir().'/pfv-fixture-locks-'.bin2hex(random_bytes(6)).'/';
    mkdir($runtime,0700); define('RUNTIME_PATH',$runtime);
    register_shutdown_function(function() use ($runtime) { foreach(glob($runtime.'*.lock') as $file)unlink($file); rmdir($runtime); });
    $types = [];
    foreach (['PfvBefore' => $argv[1], 'PfvAfter' => $argv[2]] as $name => $model) {
        $text = file_get_contents($model);
        $text = preg_replace('/class VodSearch extends Base/', 'class '.$name.' extends Base', $text, 1, $count);
        if ($count !== 1) { throw new RuntimeException('model declaration not found'); }
        eval(substr($text, strlen('<?php')));
        $class = 'app\\common\\model\\'.$name;
        $obj = new $class;
        $method = new ReflectionMethod($obj, 'indexedResultIdList');
        if (PHP_VERSION_ID < 80100) { $method->setAccessible(true); }
        $types[] = [$class, $obj, $method];
    }
    function check($label, $actual, $expected) {
        if ($actual !== $expected) { throw new RuntimeException($label.': '.json_encode($actual).' expected '.json_encode($expected).' '.(\think\Db::$failure??'')); }
    }
    $fields = 'vod_name|vod_en|vod_sub';
    $cases = [
        ['午夜航线',[5,13,31]], ['夜航',[5,13,31]], ['旧港 别名',[13]], ['airflight',[28]],
        ['ightfl',[5,13]], ['月下：',[28]], ['无此片名',[]], ['orbit',[46,47,48]],
        ['orbit ',[47]], ['cafe',null], ['CAFÉ',null], ['反斜杠\\路径',null]
    ];
    foreach ($cases as [$wd, $expected]) {
        $ref = $db->prepare('SELECT vod_id FROM pfv_fixture_0 WHERE vod_status=1 AND vod_recycle_time=0 AND (vod_name LIKE ? OR vod_en LIKE ? OR vod_sub LIKE ?) ORDER BY vod_id');
        $ref->execute(array_fill(0,3,'%'.$wd.'%'));
        $reference = array_map('intval',$ref->fetchAll(PDO::FETCH_COLUMN));
        if ($expected !== null) { check('control-'.$wd,$reference,$expected); }
        foreach ($types as [$class,$obj,$m]) { check($class.'-'.$wd,$m->invoke($obj,$wd,$fields),$reference); }
    }
    $fallback = ['SM'=>[34,42,45], '4K'=>[34], '%_'=>[34], '_'=>[34]];
    foreach ($fallback as $wd => $expected) {
        foreach ($types as [$class,$obj,$m]) {
            if ($class::isShortLatinWord($wd)) { check('short skip',$class::skipMeiliForWd('vod',$wd),true); }
            else { check('wildcard fallback', $m->invoke($obj,$wd,$fields),null); }
            $sql = $class::wdSql($fields,$wd);
            $found = $db->query('SELECT vod_id FROM pfv_fixture_0 WHERE vod_status=1 AND vod_recycle_time=0 AND '.$sql.' ORDER BY vod_id')->fetchAll(PDO::FETCH_COLUMN);
            check($class.' fallback '.$wd,array_map('intval',$found),$expected);
        }
    }
    foreach ($types as [$class,$obj,$m]) {
        check('nonstandard fields',$m->invoke($obj,'航线','vod_name|vod_sub'),null);
        check('permuted fields',$m->invoke($obj,'航线','vod_en|vod_sub|vod_name'),[5,13,31]);
    }
    [$class,$obj] = $types[1];
    if (\think\Db::$projectionReads < count($cases)) { throw new RuntimeException('new model never executed expected projection'); }
    $db->exec('DROP TEMPORARY TABLE pfv_fixture_vod_title_lookup');
    check('public entry fallback with missing projection',
        $obj->getResultIdList('午夜航线',$class::WD_FIELD_PREFIX.$fields), [5,13,31]);
    check('missing projection actually attempted',\think\Db::$missingReads,1);
    echo 'PASS ordered IDs across original model, new projection and native three-field LIKE for '.count($cases).' normal cases, '.count($fallback).' legacy cases, alternate fields, visibility, duplicate matches, missing-projection fallback.'.PHP_EOL;
}
