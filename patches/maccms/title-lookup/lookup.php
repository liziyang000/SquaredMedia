<?php
// Run from the owning MacCMS installation. Benchmark uses a connection-local table only.
$mode = $argv[1] ?? '';
if (!in_array($mode, ['bench', 'fixture', 'install', 'verify', 'remove-inactive'], true)) {
    fwrite(STDERR, "usage: php lookup.php bench|fixture|install|verify|remove-inactive\n");
    exit(2);
}
$c = require getcwd() . '/application/database.php';
$base = $c['prefix'] . 'vod';
$lookup = $base . '_title_lookup';
if (!preg_match('/^[a-zA-Z0-9_]+$/D', $lookup)) {
    throw new RuntimeException('Invalid table prefix');
}
$db = new PDO('mysql:host=' . $c['hostname'] . ';port=' . ($c['hostport'] ?: 3306)
    . ';dbname=' . $c['database'] . ';charset=utf8mb4', $c['username'], $c['password'],
    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]);
$db->exec('SET SESSION lock_wait_timeout = 4');
$label = 'PFV title lookup v1';
$ddl = "(vod_id int unsigned NOT NULL PRIMARY KEY,
    vod_name varchar(255) NOT NULL DEFAULT '',
    vod_en varchar(255) NOT NULL DEFAULT '',
    vod_sub varchar(255) NOT NULL DEFAULT '')
    ENGINE=MyISAM ROW_FORMAT=DYNAMIC DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci COMMENT='$label'";
$cols = 'vod_id,vod_name,vod_en,vod_sub';
$visible = 'v.vod_status=1 AND v.vod_recycle_time=0';
$matches = '(p.vod_name LIKE ? OR p.vod_en LIKE ? OR p.vod_sub LIKE ?)';
$rows = $db->query("SHOW FULL COLUMNS FROM `$base`")->fetchAll(PDO::FETCH_ASSOC);
$schema = array_column($rows, null, 'Field');
foreach (['vod_name', 'vod_en', 'vod_sub'] as $col) {
    $s = $schema[$col];
    if ($s['Null'] !== 'NO' || $s['Type'] !== 'varchar(255)' || $s['Default'] !== '' ||
        $s['Collation'] !== 'utf8mb3_general_ci') throw new RuntimeException("Unexpected schema: $col");
}
if ($schema['vod_id']['Type'] !== 'int unsigned' || $schema['vod_id']['Null'] !== 'NO' ||
    $schema['vod_id']['Key'] !== 'PRI') throw new RuntimeException('Unexpected primary key');
$status = $db->prepare('SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?');
$status->execute([$base]);
if ($status->fetchColumn() !== 'MyISAM') throw new RuntimeException('Unexpected source engine');
if ($mode === 'bench') {
    $tmp = 'pfv_sample_lookup';
    $db->exec("CREATE TEMPORARY TABLE $tmp $ddl");
    $hi = (int)$db->query("SELECT MAX(vod_id) FROM `$base`")->fetchColumn();
    $lo = max(0, $hi - 8191);
    $t = microtime(true);
    for ($from = $lo; $from <= $hi; $from += 512) {
        $to = min($from + 511, $hi);
        $db->exec("INSERT INTO $tmp ($cols) SELECT $cols FROM `$base` WHERE vod_id BETWEEN $from AND $to");
    }
    $filled = (int)$db->query("SELECT COUNT(*) FROM $tmp")->fetchColumn();
    echo json_encode(['source_id_range'=>[$lo,$hi], 'sample_rows'=>$filled, 'copy_s'=>round(microtime(true)-$t,3)]),"\n";
    $q = "SELECT v.vod_id FROM $tmp p IGNORE INDEX (PRIMARY)
        STRAIGHT_JOIN `$base` v FORCE INDEX (PRIMARY) ON v.vod_id=p.vod_id
        WHERE $matches AND $visible ORDER BY v.vod_id ASC";
    $baseline = "SELECT v.vod_id FROM `$base` v FORCE INDEX (PRIMARY) WHERE v.vod_id BETWEEN $lo AND $hi
        AND " . str_replace('p.', 'v.', $matches) . " AND $visible ORDER BY v.vod_id ASC";
    $explain = $db->prepare('EXPLAIN '.$q);
    $explain->execute(['%测试%', '%测试%', '%测试%']);
    echo json_encode($explain->fetchAll(PDO::FETCH_ASSOC),JSON_UNESCAPED_UNICODE),"\n";
    $name = $db->query("SELECT vod_name FROM $tmp WHERE vod_name<>'' ORDER BY vod_id DESC LIMIT 1")->fetchColumn();
    $alias = $db->query("SELECT vod_sub FROM $tmp WHERE vod_sub<>'' ORDER BY vod_id DESC LIMIT 1")->fetchColumn();
    foreach (array_unique(array_filter([$name, mb_substr($name,1,2), mb_substr((string)$alias,0,3), 'ing', '之'])) as $word) {
        $times=[]; $results=[];
        foreach ([$baseline,$q] as $query) {
            $stmt = $db->prepare($query);
            $start = microtime(true); $pat = '%'.$word.'%';
            $stmt->execute([$pat,$pat,$pat]);
            $results[]=$stmt->fetchAll(PDO::FETCH_COLUMN);
            $times[]=round(1000*(microtime(true)-$start),2);
        }
        if ($results[0] !== $results[1]) throw new RuntimeException('Sample result IDs differ');
        echo json_encode(['sample_term'=>$word,'matches'=>count($results[0]),'source_range_ms'=>$times[0],
            'slim_scan_ms'=>$times[1]],JSON_UNESCAPED_UNICODE),"\n";
    }
    exit(0);
}
$lock = $db->prepare('SELECT GET_LOCK(?, 0)');
$lock->execute(['pfv-title-setup-' . md5($c['database'] . '.' . $base)]);
if ((int)$lock->fetchColumn() !== 1) throw new RuntimeException('Another projection operation is active');
if ($mode === 'fixture') {
    $base = 'pfv_fixture_' . bin2hex(random_bytes(6));
    $lookup = $base . '_title_lookup';
}
$upsert = "INSERT INTO `$lookup` ($cols) VALUES (NEW.vod_id,NEW.vod_name,NEW.vod_en,NEW.vod_sub)
    ON DUPLICATE KEY UPDATE vod_name=NEW.vod_name,vod_en=NEW.vod_en,vod_sub=NEW.vod_sub";
$ops = [
    'DELETE' => "DELETE FROM `$lookup` WHERE vod_id=OLD.vod_id",
    'UPDATE' => "BEGIN
        IF OLD.vod_id<>NEW.vod_id THEN DELETE FROM `$lookup` WHERE vod_id=OLD.vod_id; END IF;
        IF OLD.vod_id<>NEW.vod_id OR NOT (BINARY OLD.vod_name <=> BINARY NEW.vod_name)
            OR NOT (BINARY OLD.vod_en <=> BINARY NEW.vod_en) OR NOT (BINARY OLD.vod_sub <=> BINARY NEW.vod_sub) THEN
            $upsert;
        END IF;
        END",
    'INSERT' => $upsert,
];
$triggerNames = [];
foreach ($ops as $event => $body) {
    $triggerNames[$event] = $lookup . '_a' . strtolower($event[0]);
}
function batches(PDO $db, string $table, callable $fn): void {
    $max = (int)$db->query("SELECT MAX(vod_id) FROM `$table`")->fetchColumn();
    $lastLog = microtime(true);
    for ($lo = 0; $lo <= $max; $lo += 1024) {
        $hi = min($max, $lo + 1023);
        $fn($lo, $hi);
        if (microtime(true)-$lastLog >= 15) {
            echo "through id $hi of $max\n";
            $lastLog = microtime(true);
        }
        usleep(20000);
    }
}
function verifyCopies(PDO $db, string $base, string $lookup): void {
    $different = 'NOT (BINARY v.vod_name <=> BINARY p.vod_name) OR NOT (BINARY v.vod_en <=> BINARY p.vod_en)
        OR NOT (BINARY v.vod_sub <=> BINARY p.vod_sub)';
    batches($db, $base, function ($lo,$hi) use ($db,$base,$lookup,$different) {
        $id = $db->query("SELECT v.vod_id FROM `$base` v FORCE INDEX(PRIMARY)
            LEFT JOIN `$lookup` p FORCE INDEX(PRIMARY) ON p.vod_id=v.vod_id
            WHERE v.vod_id BETWEEN $lo AND $hi AND (p.vod_id IS NULL OR $different) LIMIT 1")->fetchColumn();
        if ($id !== false) throw new RuntimeException("Missing or different projection row $id");
    });
    batches($db, $lookup, function ($lo,$hi) use ($db,$base,$lookup) {
        $id = $db->query("SELECT p.vod_id FROM `$lookup` p FORCE INDEX(PRIMARY)
            LEFT JOIN `$base` v FORCE INDEX(PRIMARY) ON v.vod_id=p.vod_id
            WHERE p.vod_id BETWEEN $lo AND $hi AND v.vod_id IS NULL LIMIT 1")->fetchColumn();
        if ($id !== false) throw new RuntimeException("Extra projection row $id");
    });
    echo "Full primary-key and byte-for-byte field verification passed\n";
}
if ($mode === 'fixture') {
    $made = [];
    try {
        $sourceDdl = str_replace('vod_id int unsigned NOT NULL PRIMARY KEY,',
            'vod_id int unsigned NOT NULL PRIMARY KEY,
             vod_status tinyint unsigned NOT NULL DEFAULT 1,vod_recycle_time int unsigned NOT NULL DEFAULT 0,', $ddl);
        foreach ([$base=>$sourceDdl,$lookup=>$ddl] as $table=>$definition) {
            $db->exec("CREATE TABLE `$table` $definition");
            $made[]=$table;
        }
        $insert = $db->prepare("INSERT INTO `$base` ($cols) VALUES (?,?,?,?)");
        $insert->execute([17, 'Before', 'before', 'old alias']);
        foreach ($ops as $event=>$body) {
            $name=$triggerNames[$event];
            $db->exec("CREATE TRIGGER `$name` AFTER $event ON `$base` FOR EACH ROW $body");
        }
        $insert->execute([18, 'New', 'new', 'first alias']);
        $db->exec("UPDATE `$base` SET vod_name='WhileBackfill' WHERE vod_id=17");
        $db->exec("INSERT INTO `$lookup` ($cols) SELECT $cols FROM `$base` WHERE 1
            ON DUPLICATE KEY UPDATE vod_id=`$lookup`.vod_id");
        verifyCopies($db,$base,$lookup);
        $db->exec("UPDATE `$base` SET vod_name='NEW ',vod_sub='FIRST Alias ' WHERE vod_id=18");
        verifyCopies($db,$base,$lookup);
        $db->exec("UPDATE `$base` SET vod_id=19 WHERE vod_id=18");
        $db->exec("REPLACE INTO `$base` ($cols) VALUES (17,'新片','NEW','别名')");
        $db->exec("DELETE FROM `$base` WHERE vod_id=19");
        verifyCopies($db,$base,$lookup);
        $q=$db->prepare("SELECT v.vod_id FROM `$lookup` p IGNORE INDEX(PRIMARY)
            STRAIGHT_JOIN `$base` v FORCE INDEX(PRIMARY) ON v.vod_id=p.vod_id WHERE $matches AND $visible ORDER BY v.vod_id ASC");
        $assertMatches=function($word,$expected)use($q) {
            $pat='%'.$word.'%';$q->execute([$pat,$pat,$pat]);
            if (array_map('intval',$q->fetchAll(PDO::FETCH_COLUMN))!==$expected) throw new RuntimeException('Fixture results differ');
        };
        $assertMatches('别',[17]);
        $db->exec("UPDATE `$base` SET vod_status=0 WHERE vod_id=17");$assertMatches('别',[]);
        $db->exec("UPDATE `$base` SET vod_status=1,vod_recycle_time=1 WHERE vod_id=17");$assertMatches('别',[]);
        $db->exec("TRUNCATE TABLE `$base`");$assertMatches('别',[]);
        $insert->execute([17,'Returned','returned','replacement']);$assertMatches('别',[]);$assertMatches('PLACE',[17]);
        verifyCopies($db,$base,$lookup);
        echo "Fixture passed: insert, concurrent-order backfill, byte-changing updates, primary-key change, REPLACE, DELETE, live status/recycle, TRUNCATE and id reuse\n";
    } finally {
        // Dropping the source first automatically drops its fixture triggers.
        foreach ($made as $table) $db->exec("DROP TABLE `$table`");
    }
    exit(0);
}
$comment = $db->prepare('SELECT TABLE_COMMENT FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?');
$comment->execute([$lookup]);
$marker = $comment->fetchColumn();
$found = [];
$stmt = $db->prepare('SELECT EVENT_OBJECT_TABLE,ACTION_TIMING,EVENT_MANIPULATION,ACTION_STATEMENT FROM information_schema.TRIGGERS
    WHERE TRIGGER_SCHEMA=DATABASE() AND TRIGGER_NAME=?');
foreach ($triggerNames as $event=>$name) {
    $stmt->execute([$name]);
    $existing = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$existing) continue;
    if ($existing['EVENT_OBJECT_TABLE'] !== $base || $existing['ACTION_TIMING'] !== 'AFTER' ||
        $existing['EVENT_MANIPULATION'] !== $event || strpos($existing['ACTION_STATEMENT'], $lookup) === false)
        throw new RuntimeException("Trigger name already in unrelated use: $name");
    $found[]=$name;
}
if ($mode === 'remove-inactive') {
    // The deployment owner restores/verifies the old model before removal.
    $model = file_get_contents(getcwd().'/application/common/model/VodSearch.php');
    if ($model === false || stripos($model, '_title_lookup') !== false)
        throw new RuntimeException('Restore and verify the previous application reader before removal');
    if ($marker !== false && $marker !== $label) throw new RuntimeException('Unrelated table owns the projection name');
    foreach ($found as $name) $db->exec("DROP TRIGGER `$name`");
    if ($marker !== false) $db->exec("DROP TABLE `$lookup`");
    echo "Inactive projection removed\n";
    exit(0);
}
if ($mode === 'verify') {
    if ($marker !== $label || count($found) !== count($ops)) throw new RuntimeException('Projection or trigger set incomplete');
    verifyCopies($db, $base, $lookup);
    exit(0);
}
if ($marker !== false || $found) throw new RuntimeException('Reserved projection objects already exist');
$created = [];
try {
    $db->exec("CREATE TABLE `$lookup` $ddl");
    $created[] = "DROP TABLE `$lookup`";
    foreach ($ops as $event=>$body) {
        $name = $triggerNames[$event];
        $db->exec("CREATE TRIGGER `$name` AFTER $event ON `$base` FOR EACH ROW $body");
        $created[] = "DROP TRIGGER `$name`";
    }
    echo "DML capture in place; copying projection in batches\n";
    batches($db, $base, function ($lo,$hi) use ($db,$base,$lookup,$cols) {
        // Same-engine short statements take source/target locks together with captured DML.
        $db->exec("INSERT INTO `$lookup` ($cols)
            SELECT $cols FROM `$base` FORCE INDEX(PRIMARY) WHERE vod_id BETWEEN $lo AND $hi
            ON DUPLICATE KEY UPDATE vod_id=`$lookup`.vod_id");
    });
    verifyCopies($db, $base, $lookup);
    echo "Projection ready; application reader has not been switched\n";
} catch (Throwable $e) {
    // Drop triggers before their table. On connection loss, remove-inactive can finish cleanup.
    foreach (array_reverse($created) as $sql) $db->exec($sql);
    throw $e;
}
