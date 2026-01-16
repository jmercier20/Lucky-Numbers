-- Matrix entity
CREATE TABLE IF NOT EXISTS game.bank (
    gid UUID NOT NULL,
    matrix JSONB,
    UNIQUE(gid)
);

INSERT INTO  game.bank (gid, matrix)
VALUES ('8c594e5f-3378-4e04-8bbb-6d04565bdff4', '{
  "spot_reals": [[1,2,3,4,5], [5,10,15,20,15], [50,100,150,200,250],[200,400,600,800,1000], [5000,10000,15000,20000,25000]],
  "match_reals": [[2,4,6,8,10], [10,20,30,40,50], [100,200,300,400,500], [1000,2000,3000,4000,5000]],
  "hit_reals": [[1,2,3,4,5], [2,4,6,8,10], [10,20,30,40,50], [100,200,300,400,500]],
  "wheels": [
    {
      "type": "win",
      "value": 20
    },
    {
      "type": "win",
      "value": 50
    },
    {
      "type": "win",
      "value": 75
    },
    {
      "type": "win",
      "value": 100
    },
    {
      "type": "win",
      "value": 150
    },
    {
      "type": "win",
      "value": 200
    },
    {
      "type": "win",
      "value": 500
    },
    {
      "type": "free-spin",
      "value": 10
    },
    {
      "type": "free-spin",
      "value": 15
    },
    {
      "type": "free-spin",
      "value": 20
    },
    {
      "type": "multiplication",
      "value": 25
    },
    {
      "type": "multiplication",
      "value": 50
    },
    {
      "type": "multiplication",
      "value": 100
    }
  ],
  "treasure": {
    "box_credits": [5, 10, 15, 20, 25],
    "win_boxes": 3,
    "total_boxes": 8
  }
}');
