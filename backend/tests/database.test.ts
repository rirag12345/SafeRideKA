import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accident } from '../../shared/tests/fixtures';
import { openDatabase, readAccidents, replaceAccidents, seedDatabase } from '../src/database';

test('database replacement is validated and transactional; seeding preserves existing data', () => {
	const database = openDatabase(':memory:');
	try {
		replaceAccidents(database, [accident()]);
		seedDatabase(database);
		assert.deepEqual(readAccidents(database).features, [accident()]);
		assert.throws(() => replaceAccidents(database, [accident('bad', 0)]));
		assert.deepEqual(readAccidents(database).features, [accident()]);

		database.exec(`
      CREATE TRIGGER reject_test BEFORE INSERT ON accidents
      WHEN NEW.id = 'reject'
      BEGIN SELECT RAISE(ABORT, 'test failure'); END;
    `);
		assert.throws(() => replaceAccidents(database, [accident('new'), accident('reject')]));
		assert.deepEqual(readAccidents(database).features, [accident()]);
		replaceAccidents(database, [accident('replacement')]);
		assert.deepEqual(readAccidents(database).features, [accident('replacement')]);
		assert.ok(
			database.prepare("SELECT name FROM sqlite_master WHERE name = 'accidents_year_idx'").get(),
		);
	} finally {
		database.close();
	}
});

test('an empty database is seeded with the bundled demo data', () => {
	const database = openDatabase(':memory:');
	try {
		seedDatabase(database);
		assert.ok(readAccidents(database).features.length > 0);
	} finally {
		database.close();
	}
});
