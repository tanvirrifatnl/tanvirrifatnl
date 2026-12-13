import * as migration_20260618_024555 from './20260618_024555';
import * as migration_20260619_140000 from './20260619_140000';
import * as migration_20260621_130722 from './20260621_130722';
import * as migration_20260621_143540 from './20260621_143540';
import * as migration_20260621_165951 from './20260621_165951';
import * as migration_20260621_172414 from './20260621_172414';
import * as migration_20260704_120000 from './20260704_120000';
import * as migration_20260704_130000 from './20260704_130000';
import * as migration_20260722_201018 from './20260722_201018';
import * as migration_20261011_175411 from './20261011_175411';
import * as migration_20261101_000000 from './20261101_000000';
import * as migration_20261102_204030 from './20261102_204030';

export const migrations = [
  {
    up: migration_20260618_024555.up,
    down: migration_20260618_024555.down,
    name: '20260618_024555',
  },
  {
    up: migration_20260619_140000.up,
    down: migration_20260619_140000.down,
    name: '20260619_140000',
  },
  {
    up: migration_20260621_130722.up,
    down: migration_20260621_130722.down,
    name: '20260621_130722',
  },
  {
    up: migration_20260621_143540.up,
    down: migration_20260621_143540.down,
    name: '20260621_143540',
  },
  {
    up: migration_20260621_165951.up,
    down: migration_20260621_165951.down,
    name: '20260621_165951',
  },
  {
    up: migration_20260621_172414.up,
    down: migration_20260621_172414.down,
    name: '20260621_172414',
  },
  {
    up: migration_20260704_120000.up,
    down: migration_20260704_120000.down,
    name: '20260704_120000',
  },
  {
    up: migration_20260704_130000.up,
    down: migration_20260704_130000.down,
    name: '20260704_130000',
  },
  {
    up: migration_20260722_201018.up,
    down: migration_20260722_201018.down,
    name: '20260722_201018',
  },
  {
    up: migration_20261011_175411.up,
    down: migration_20261011_175411.down,
    name: '20261011_175411',
  },
  {
    up: migration_20261101_000000.up,
    down: migration_20261101_000000.down,
    name: '20261101_000000',
  },
  {
    up: migration_20261102_204030.up,
    down: migration_20261102_204030.down,
    name: '20261102_204030'
  },
];
