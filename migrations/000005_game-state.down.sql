--DROP User index;
DROP INDEX IF EXISTS user_idx;

--DROP updateState entity;
DROP TABLE IF EXISTS game.state CASCADE;

--DROP STATE action;
DROP TYPE game.STATE_ACTION;

--DROP STATE type;
DROP TYPE game.STATE_TYPE;

--DROP Game schema;
DROP SCHEMA IF EXISTS game CASCADE;