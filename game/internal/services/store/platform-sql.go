package store

const userProfile = `
	select id, role, pass_hash 
	from platform.user
	where login = $1;
`

const createProfile = `
	insert into platform.user (id, login, pass_hash, role, coins)
	values ($1, $2, $3, $4, $5)
	returning id;
`

const userCoins = `
	select coins
	from platform.user
	where id = $1;
`

const game = `
	select title
	from platform.game
	where id = $1;
`

const ledger = `
	insert into platform.ledger (uid, gid, sid, debit, credit, created_at)
	values ($1, $2, $3, $4, $5, $6);
`

const setUserCoins = `
	update platform.user
	set coins = coins + $2
	where id = $1;
`
