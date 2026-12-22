<?php
declare(strict_types=1);

// CLI only. The source connection needs SELECT access, never a schema change.
if (PHP_SAPI !== 'cli') {
    exit(1);
}

function refreshPingfangCatalog(PDO $source, string $table, string $path): int
{
    if (!preg_match('/^[a-zA-Z0-9_]+$/D', $table) || !str_ends_with($path, '.sqlite')) {
        throw new InvalidArgumentException('Invalid catalog table or output path.');
    }
    $lock = fopen($path . '.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) {
        throw new RuntimeException('A catalog refresh is already running.');
    }
    $tmp = $path . '.building';
    try {
        if (file_exists($tmp)) {
            unlink($tmp);
        }
        $target = new PDO('sqlite:' . $tmp, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        $target->exec('PRAGMA journal_mode=OFF');
        $target->exec('PRAGMA temp_store=FILE');
        $target->beginTransaction();
        $target->exec('CREATE TABLE vod (
            vod_id INTEGER PRIMARY KEY, type_id INTEGER, vod_status INTEGER, vod_recycle_time INTEGER,
            vod_letter TEXT COLLATE NOCASE, vod_area TEXT COLLATE NOCASE, vod_year TEXT COLLATE NOCASE,
            vod_lang TEXT COLLATE NOCASE, vod_class TEXT COLLATE NOCASE,
            vod_time INTEGER, vod_hits INTEGER, vod_score REAL
        )');
        $insert = $target->prepare('INSERT INTO vod VALUES (?,?,?,?,?,?,?,?,?,?,?,?)');
        // Keep MyISAM read locks short and bound the sweep even during imports.
        $last = (int) $source->query("SELECT MAX(vod_id) FROM `$table`")->fetchColumn();
        $select = $source->prepare("SELECT /*+ MAX_EXECUTION_TIME(2500) */
            vod_id,type_id,vod_status,vod_recycle_time,vod_letter,vod_area,vod_year,vod_lang,vod_class,vod_time,vod_hits,vod_score
            FROM `$table` WHERE vod_id > ? AND vod_id <= ? ORDER BY vod_id LIMIT 1500");
        $id = $count = 0;
        while ($id < $last) {
            $select->execute([$id, $last]);
            $rows = $select->fetchAll(PDO::FETCH_NUM);
            if (!$rows) {
                break;
            }
            foreach ($rows as $row) {
                $id = (int) $row[0];
                if ((int) $row[2] === 1 && (int) $row[3] === 0) {
                    $insert->execute($row);
                    ++$count;
                }
            }
            usleep(20000);
        }
        if (!$count) {
            throw new RuntimeException('Refusing to replace the catalog with an empty snapshot.');
        }
        foreach (['vod_time', 'vod_hits', 'vod_score', 'vod_letter', 'type_id', 'vod_year'] as $field) {
            $target->exec("CREATE INDEX idx_$field ON vod ($field, vod_id)");
        }
        $target->exec('ANALYZE');
        $target->commit();
        $insert = $target = null;
        if (!rename($tmp, $path)) {
            throw new RuntimeException('Cannot publish the catalog.');
        }
        return $count;
    } finally {
        if (is_file($tmp)) {
            unlink($tmp);
        }
        fclose($lock);
    }
}

if (realpath($_SERVER['SCRIPT_FILENAME']) === __FILE__) {
    if ($argc !== 3) {
        fwrite(STDERR, "Usage: php refresh-pingfang-catalog.php MACCMS_ROOT OUTPUT.sqlite\n");
        exit(2);
    }
    umask(0027);
    try {
        $config = require $argv[1] . '/application/database.php';
        $source = new PDO('mysql:host=' . $config['hostname'] . ';port=' . ($config['hostport'] ?: 3306)
            . ';dbname=' . $config['database'] . ';charset=utf8mb4', $config['username'], $config['password'],
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]);
        $count = refreshPingfangCatalog($source, $config['prefix'] . 'vod', $argv[2]);
        echo "Catalog refreshed: $count active rows\n";
    } catch (Throwable $e) {
        fwrite(STDERR, 'Catalog refresh failed (' . get_class($e) . ' ' . $e->getCode() . ') at line ' . $e->getLine() . "\n");
        exit(1);
    }
}
