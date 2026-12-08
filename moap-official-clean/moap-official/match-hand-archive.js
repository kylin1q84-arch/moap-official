// Curated, read-only supplementary evidence. No database writes or score reconstruction.
// The original notation after the semicolon is retained verbatim, not interpreted as net points.
// Confirmed source nicknames; official IDs are used for all statistics.
export const HAND_PLAYER_ALIASES = Object.freeze({
  "阿鬼":"P003", "老罗":"P001", "升哥":"P005"
});
export const HAND_ARCHIVES = Object.freeze({
  "MOAP0066": {
    "matchId": "MOAP0066",
    "date": "2026-08-20",
    "source": "用户提供的第66场原始逐手截图、两张正式对位截图、第14手、屁胡即自摸及原表单点收支补充确认",
    "rulesVersion": "老铁门国标麻将番种特供版",
    "pointsPerFan": 1,
    "officialScores": {
      "P001": 36,
      "P002": -25,
      "P003": 1,
      "P004": -13,
      "P005": 1
    },
    "officialDirections": [
      {
        "fromPlayerId": "P001",
        "toPlayerId": "P002",
        "points": 31
      },
      {
        "fromPlayerId": "P001",
        "toPlayerId": "P003",
        "points": -2
      },
      {
        "fromPlayerId": "P001",
        "toPlayerId": "P004",
        "points": 1
      },
      {
        "fromPlayerId": "P001",
        "toPlayerId": "P005",
        "points": 6
      },
      {
        "fromPlayerId": "P002",
        "toPlayerId": "P001",
        "points": -31
      },
      {
        "fromPlayerId": "P002",
        "toPlayerId": "P003",
        "points": 5
      },
      {
        "fromPlayerId": "P002",
        "toPlayerId": "P004",
        "points": 4
      },
      {
        "fromPlayerId": "P002",
        "toPlayerId": "P005",
        "points": -3
      },
      {
        "fromPlayerId": "P003",
        "toPlayerId": "P001",
        "points": 2
      },
      {
        "fromPlayerId": "P003",
        "toPlayerId": "P002",
        "points": -5
      },
      {
        "fromPlayerId": "P003",
        "toPlayerId": "P004",
        "points": 4
      },
      {
        "fromPlayerId": "P003",
        "toPlayerId": "P005",
        "points": 0
      },
      {
        "fromPlayerId": "P004",
        "toPlayerId": "P001",
        "points": 2
      },
      {
        "fromPlayerId": "P004",
        "toPlayerId": "P002",
        "points": -4
      },
      {
        "fromPlayerId": "P004",
        "toPlayerId": "P003",
        "points": -7
      },
      {
        "fromPlayerId": "P004",
        "toPlayerId": "P005",
        "points": -4
      },
      {
        "fromPlayerId": "P005",
        "toPlayerId": "P001",
        "points": -8
      },
      {
        "fromPlayerId": "P005",
        "toPlayerId": "P002",
        "points": 3
      },
      {
        "fromPlayerId": "P005",
        "toPlayerId": "P003",
        "points": 2
      },
      {
        "fromPlayerId": "P005",
        "toPlayerId": "P004",
        "points": 4
      }
    ],
    "hands": [
      {
        "number": 1,
        "raw": "韬骏暗杠，流局，陈丰场外；韬骏+6",
        "sitOutId": "P002",
        "outcome": "draw",
        "winnerId": null,
        "method": null,
        "discarderId": null,
        "pattern": "韬骏暗杠"
      },
      {
        "number": 2,
        "raw": "韬骏屁胡，全明杠，阿鬼暗杠，陈丰场外；韬骏+9，阿鬼+6",
        "sitOutId": "P002",
        "outcome": "win",
        "winnerId": "P004",
        "method": "self",
        "discarderId": null,
        "pattern": "屁胡"
      },
      {
        "number": 3,
        "raw": "升哥门前清自摸，陈丰场外；升哥+9",
        "sitOutId": "P002",
        "outcome": "win",
        "winnerId": "P005",
        "method": "self",
        "discarderId": null,
        "pattern": "门前清、屁胡"
      },
      {
        "number": 4,
        "raw": "阿鬼点老罗小清，陈丰场外；阿鬼+3",
        "sitOutId": "P002",
        "outcome": "win",
        "winnerId": "P003",
        "method": "discard",
        "discarderId": "P001",
        "pattern": "混一色"
      },
      {
        "number": 5,
        "raw": "流局，阿鬼场外",
        "sitOutId": "P003",
        "outcome": "draw",
        "winnerId": null,
        "method": null,
        "discarderId": null,
        "pattern": ""
      },
      {
        "number": 6,
        "raw": "流局1，阿鬼场外",
        "sitOutId": "P003",
        "outcome": "draw",
        "winnerId": null,
        "method": null,
        "discarderId": null,
        "pattern": ""
      },
      {
        "number": 7,
        "raw": "老罗屁胡，阿鬼场外；老罗+6",
        "sitOutId": "P003",
        "outcome": "win",
        "winnerId": "P001",
        "method": "self",
        "discarderId": null,
        "pattern": "屁胡"
      },
      {
        "number": 8,
        "raw": "阿鬼两个明杠，陈丰明杠，韬骏点升哥小清，老罗场外；阿鬼+6，陈丰+3，韬骏+3",
        "sitOutId": "P001",
        "outcome": "win",
        "winnerId": "P004",
        "method": "discard",
        "discarderId": "P005",
        "pattern": "混一色"
      },
      {
        "number": 9,
        "raw": "老罗明杠，升哥点阿鬼小清，韬骏场外；老罗+3，升哥+3",
        "sitOutId": "P004",
        "outcome": "win",
        "winnerId": "P005",
        "method": "discard",
        "discarderId": "P003",
        "pattern": "混一色"
      },
      {
        "number": 10,
        "raw": "韬骏六朵花，老罗清龙自摸，升哥场外；韬骏+9，老罗+15",
        "sitOutId": "P005",
        "outcome": "win",
        "winnerId": "P001",
        "method": "self",
        "discarderId": null,
        "pattern": "清龙"
      },
      {
        "number": 11,
        "raw": "韬骏明杠，陈丰明杠，陈丰四朵花，流局，老罗场外；韬骏+3，陈丰+6",
        "sitOutId": "P001",
        "outcome": "draw",
        "winnerId": null,
        "method": null,
        "discarderId": null,
        "pattern": ""
      },
      {
        "number": 12,
        "raw": "韬骏屁胡，老罗场外；韬骏+6",
        "sitOutId": "P001",
        "outcome": "win",
        "winnerId": "P004",
        "method": "self",
        "discarderId": null,
        "pattern": "屁胡"
      },
      {
        "number": 13,
        "raw": "陈丰明杠，老罗四朵花，老罗点升哥一色四步高大清，韬骏场外；陈丰+3，老罗+12",
        "sitOutId": "P004",
        "outcome": "win",
        "winnerId": "P001",
        "method": "discard",
        "discarderId": "P005",
        "pattern": "一色四步高、清一色"
      },
      {
        "number": 14,
        "raw": "阿鬼明杠，升哥点韬骏大清，老罗场外；阿鬼+3，升哥+6",
        "confirmedMelds": [{"playerId":"P003","type":"明杠","sourcePoints":3}],
        "sitOutId": "P001",
        "outcome": "win",
        "winnerId": "P005",
        "method": "discard",
        "discarderId": "P004",
        "pattern": "清一色"
      },
      {
        "number": 15,
        "raw": "韬骏明杠，老罗点陈丰一个杠，流局，升哥场外；韬骏+3，老罗+1",
        "sitOutId": "P005",
        "outcome": "draw",
        "winnerId": null,
        "method": null,
        "discarderId": null,
        "pattern": ""
      },
      {
        "number": 16,
        "raw": "阿鬼屁胡，升哥场外；阿鬼+6",
        "sitOutId": "P005",
        "outcome": "win",
        "winnerId": "P003",
        "method": "self",
        "discarderId": null,
        "pattern": "屁胡"
      },
      {
        "number": 17,
        "raw": "老罗明杠，陈丰暗杠，陈丰小清自摸，阿鬼场外；老罗+3，陈丰+18",
        "sitOutId": "P003",
        "outcome": "win",
        "winnerId": "P002",
        "method": "self",
        "discarderId": null,
        "pattern": "混一色"
      },
      {
        "number": 18,
        "raw": "韬骏又屁胡，陈丰场外；韬骏+6",
        "sitOutId": "P002",
        "outcome": "win",
        "winnerId": "P004",
        "method": "self",
        "discarderId": null,
        "pattern": "屁胡"
      },
      {
        "number": 19,
        "raw": "升哥五朵花，老罗七小对自摸，韬骏场外；升哥+6，老罗+27",
        "sitOutId": "P004",
        "outcome": "win",
        "winnerId": "P001",
        "method": "self",
        "discarderId": null,
        "pattern": "七小对"
      },
      {
        "number": 20,
        "raw": "陈丰四朵花，升哥点韬骏小清，老罗场外；陈丰+3，升哥+3",
        "sitOutId": "P001",
        "outcome": "win",
        "winnerId": "P005",
        "method": "discard",
        "discarderId": "P004",
        "pattern": "混一色"
      },
      {
        "number": 21,
        "raw": "韬骏明杠，陈丰单点阿鬼小清，升哥场外；韬骏+3，陈丰+3",
        "sitOutId": "P005",
        "outcome": "win",
        "winnerId": "P002",
        "method": "discard",
        "discarderId": "P003",
        "pattern": "混一色"
      },
      {
        "number": 22,
        "raw": "阿鬼小清碰碰胡自摸，老罗四朵花，老罗暗杠，陈丰场外；阿鬼+15，老罗+9",
        "sitOutId": "P002",
        "outcome": "win",
        "winnerId": "P003",
        "method": "self",
        "discarderId": null,
        "pattern": "混一色、碰碰胡"
      },
      {
        "number": 23,
        "raw": "老罗点陈丰七小对，阿鬼场外；老罗+8",
        "sitOutId": "P003",
        "outcome": "win",
        "winnerId": "P001",
        "method": "discard",
        "discarderId": "P002",
        "pattern": "七小对"
      },
      {
        "number": 24,
        "raw": "陈丰自摸碰碰胡，陈丰明杠，老罗场外；陈丰+12",
        "sitOutId": "P001",
        "outcome": "win",
        "winnerId": "P002",
        "method": "self",
        "discarderId": null,
        "pattern": "碰碰胡"
      },
      {
        "number": 25,
        "raw": "阿鬼大清自摸，陈丰场外；阿鬼+21",
        "sitOutId": "P002",
        "outcome": "win",
        "winnerId": "P003",
        "method": "self",
        "discarderId": null,
        "pattern": "清一色"
      },
      {
        "number": 26,
        "raw": "老罗四朵花，老罗点陈丰七小对，阿鬼场外；老罗+11",
        "sitOutId": "P003",
        "outcome": "win",
        "winnerId": "P001",
        "method": "discard",
        "discarderId": "P002",
        "pattern": "七小对"
      },
      {
        "number": 27,
        "raw": "韬骏再屁胡，老罗场外；韬骏+6",
        "sitOutId": "P001",
        "outcome": "win",
        "winnerId": "P004",
        "method": "self",
        "discarderId": null,
        "pattern": "屁胡"
      },
      {
        "number": 28,
        "raw": "升哥杠上胡大清自摸，韬骏场外；升哥+27",
        "confirmedMelds": [{"playerId":"P005","type":"明杠","sourcePoints":3,"supplemental":true}],
        "confirmedWinFans": [{"name":"清一色","fans":6},{"name":"自摸","fans":1},{"name":"杠上开花","fans":1}],
        "sitOutId": "P004",
        "outcome": "win",
        "winnerId": "P005",
        "method": "self",
        "discarderId": null,
        "pattern": "杠上胡、清一色"
      },
      {
        "number": 29,
        "raw": "阿鬼再屁胡，升哥场外；阿鬼+6",
        "sitOutId": "P005",
        "outcome": "win",
        "winnerId": "P003",
        "method": "self",
        "discarderId": null,
        "pattern": "屁胡"
      },
      {
        "number": 30,
        "raw": "老罗明杠，升哥杠上屁胡，两个暗杠，阿鬼场外；老罗+3，升哥+21",
        "sitOutId": "P003",
        "outcome": "win",
        "winnerId": "P005",
        "method": "self",
        "discarderId": null,
        "pattern": "杠上屁胡"
      }
    ]
  }
});
