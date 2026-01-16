package store

const stateById = `
	select id, gid, uid, credit, next_action, prev_action, type, base_id, re_base_id, free_spins,  created_at, stage
	from game.state
	where id = $1;
`

const userState = `
	select id, credit, next_action, prev_action, type, base_id, re_base_id, free_spins,  created_at, stage
	from game.state
	where uid = $2 and gid = $1
	order by created_at desc
	limit 1;
`
const persistState = `
	insert into game.state (id, gid, uid, credit, next_action, prev_action, type, base_id, re_base_id, free_spins,  created_at, stage)
	values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12);
`

const persistSpin = `
	insert into game.spin (sid, win, board)
	values ($1, $2, $3);
`

const persistWheelSpin = `
	insert into game.wheel (sid, win, roulette)
	values ($1, $2, $3);
`

const persistBoxCheck = `
	insert into game.box (sid, win, strides)
	values ($1, $2, $3);
`

const spinBySID = `
	select sid, win, board from game.spin where sid = $1;
`

const boxCheckBySID = `
	select sid, win, strides from game.box where sid = $1;
`

const bankByGID = `
	select gid, matrix from game.bank where gid = $1;
`
