// Curated, read-only supplementary evidence. No database writes or score reconstruction.
// The original notation after the semicolon is retained verbatim, not interpreted as net points.
// Confirmed source nicknames; official IDs are used for all statistics.
export const HAND_PLAYER_ALIASES = Object.freeze({
  "阿鬼":"P003", "老罗":"P001", "升哥":"P005"
});
import { archive72, archive73 } from "./match-72-73-data.js";
import { lateArchives } from "./match-74-80-data.js";
export const HAND_ARCHIVES = Object.freeze({...lateArchives,MOAP0072:archive72,MOAP0073:archive73,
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
  },
  "MOAP0067": {
  "matchId": "MOAP0067",
  "date": null,
  "source": "用户提供第67场37手原始记录及2026-12-08独立复算确认；2026-12-11用户确认增加吴韬骏收陈毓圣单点杠1分，暂归第37局；比赛日期采用系统场次日期。原方向格为此前复核记录。",
  "rulesVersion": "老铁门国标麻将番种特供版",
  "pointsPerFan": 1,
  "officialScores": {
    "P001": 12,
    "P003": -13,
    "P004": 67,
    "P005": -66
  },
  "officialDirections": [
    {
      "fromPlayerId": "P001",
      "toPlayerId": "P003",
      "points": 3
    },
    {
      "fromPlayerId": "P001",
      "toPlayerId": "P004",
      "points": -8
    },
    {
      "fromPlayerId": "P001",
      "toPlayerId": "P005",
      "points": 17
    },
    {
      "fromPlayerId": "P003",
      "toPlayerId": "P001",
      "points": -3
    },
    {
      "fromPlayerId": "P003",
      "toPlayerId": "P004",
      "points": -24
    },
    {
      "fromPlayerId": "P003",
      "toPlayerId": "P005",
      "points": 14
    },
    {
      "fromPlayerId": "P004",
      "toPlayerId": "P001",
      "points": 8
    },
    {
      "fromPlayerId": "P004",
      "toPlayerId": "P003",
      "points": 24
    },
    {
      "fromPlayerId": "P004",
      "toPlayerId": "P005",
      "points": 35
    },
    {
      "fromPlayerId": "P005",
      "toPlayerId": "P001",
      "points": -17
    },
    {
      "fromPlayerId": "P005",
      "toPlayerId": "P003",
      "points": -14
    },
    {
      "fromPlayerId": "P005",
      "toPlayerId": "P004",
      "points": -35
    }
  ],
  "hands": [
    {
      "number": 1,
      "raw": "老罗一个全明杠，升哥屁胡自摸；老罗+3，升哥+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 2,
      "raw": "韬骏四朵花，阿鬼点韬骏小清；韬骏+3，阿鬼+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P004",
      "pattern": "混一色"
    },
    {
      "number": 3,
      "raw": "老罗一个全明杠，老罗点韬骏大清；老罗+9",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "discard",
      "discarderId": "P004",
      "pattern": "清一色"
    },
    {
      "number": 4,
      "raw": "老罗一个全明杠，韬骏屁胡自摸；老罗+3，韬骏+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 5,
      "raw": "升哥屁胡自摸；升哥+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 6,
      "raw": "韬骏四朵花，韬骏花上屁胡；韬骏+12",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "花上胡、屁胡"
    },
    {
      "number": 7,
      "raw": "老罗门前清花上屁胡；老罗+12",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "门前清、花上胡、屁胡"
    },
    {
      "number": 8,
      "raw": "升哥全明杠，韬骏点升哥小清；升哥+3，韬骏+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "混一色"
    },
    {
      "number": 9,
      "raw": "韬骏一个全明杠，老罗一个全明杠，阿鬼点老罗大清；韬骏+3，老罗+3，阿鬼+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P001",
      "pattern": "清一色"
    },
    {
      "number": 10,
      "raw": "阿鬼点升哥字一色对对胡，阿鬼一个全明杠；阿鬼+20",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "字一色、碰碰胡"
    },
    {
      "number": 11,
      "raw": "韬骏一个全明杠，韬骏屁胡；韬骏+9",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 12,
      "raw": "韬骏一个全明杠，韬骏屁胡2；韬骏+9",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 13,
      "raw": "升哥一个全明杠，升哥点阿鬼小清；升哥+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "discard",
      "discarderId": "P003",
      "pattern": "混一色"
    },
    {
      "number": 14,
      "raw": "韬骏一个全明杠、一个暗杠，阿鬼一个全明杠，老罗大清海底捞自摸；韬骏+9，阿鬼+3，老罗+24",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "清一色、海底捞月"
    },
    {
      "number": 15,
      "raw": "韬骏点阿鬼一个杠，阿鬼一个全明杠，升哥点阿鬼大清；韬骏+1，阿鬼+3，升哥+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "discard",
      "discarderId": "P003",
      "pattern": "清一色"
    },
    {
      "number": 16,
      "raw": "韬骏四朵花，韬骏花上屁胡2；韬骏+12",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "花上胡、屁胡"
    },
    {
      "number": 17,
      "raw": "阿鬼点韬骏大清；阿鬼+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P004",
      "pattern": "清一色"
    },
    {
      "number": 18,
      "raw": "老罗一个暗杠、一个全明杠，韬骏一个明杠，点升哥一个明杠、一个暗杠，杠上小清胡，三杠自摸；老罗+9，韬骏+43",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "三杠、混一色、杠上开花"
    },
    {
      "number": 19,
      "raw": "阿鬼一个全明杠，升哥一个暗杠，流局；阿鬼+3，升哥+6",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 20,
      "raw": "老罗两个明杠，阿鬼一个暗杠，升哥一个明杠，流局；老罗+6，阿鬼+6，升哥+3",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 21,
      "raw": "阿鬼一个明杠，升哥四朵花，韬骏海底捞屁胡；阿鬼+3，升哥+3，韬骏+9",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡、海底捞月"
    },
    {
      "number": 22,
      "raw": "韬骏门前清屁胡；韬骏+9",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡、门前清"
    },
    {
      "number": 23,
      "raw": "老罗一个暗杠，阿鬼点韬骏花龙；老罗+6，阿鬼+2",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P004",
      "pattern": "花龙"
    },
    {
      "number": 24,
      "raw": "老罗四朵花，老罗屁胡；老罗+9",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 25,
      "raw": "升哥四朵花，老罗点升哥大清；升哥+3，老罗+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "清一色"
    },
    {
      "number": 26,
      "raw": "韬骏门前清屁胡1；韬骏+9",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡、门前清"
    },
    {
      "number": 27,
      "raw": "老罗四朵花、一个明杠，升哥点老罗七小对；老罗+6，升哥+8",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "discard",
      "discarderId": "P001",
      "pattern": "七小对"
    },
    {
      "number": 28,
      "raw": "老罗一个全明杠，阿鬼点老罗一个杠，韬骏一个全明杠，升哥点韬骏一个小清；老罗+3，阿鬼+1，韬骏+3，升哥+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "discard",
      "discarderId": "P004",
      "pattern": "混一色"
    },
    {
      "number": 29,
      "raw": "阿鬼大清自摸；阿鬼+21",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "self",
      "discarderId": null,
      "pattern": "清一色"
    },
    {
      "number": 30,
      "raw": "阿鬼一个全明杠，升哥一个全明杠，老罗点韬骏七小对；阿鬼+3，升哥+3，老罗+8",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "discard",
      "discarderId": "P004",
      "pattern": "七小对"
    },
    {
      "number": 31,
      "raw": "阿鬼四朵花、一个全明杠，韬骏点阿鬼小清；阿鬼+6，韬骏+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "discard",
      "discarderId": "P003",
      "pattern": "混一色"
    },
    {
      "number": 32,
      "raw": "阿鬼屁胡；阿鬼+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 33,
      "raw": "韬骏点老罗小清；韬骏+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "discard",
      "discarderId": "P001",
      "pattern": "混一色"
    },
    {
      "number": 34,
      "raw": "升哥一个明杠，韬骏一个明杠，阿鬼一个明杠，阿鬼四朵花，老罗点升哥小清一色三步高；升哥+3，韬骏+3，阿鬼+6，老罗+5",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "一色三步高、混一色"
    },
    {
      "number": 35,
      "raw": "韬骏一个暗杠，韬骏屁胡；韬骏+12",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 36,
      "raw": "升哥门前清屁胡；升哥+9",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡、门前清"
    },
    {
      "number": 37,
      "raw": "老罗五朵花，阿鬼点升哥一个杠，流局；老罗+6，阿鬼+1",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    }
  ]
},
  "MOAP0068": {
  "matchId": "MOAP0068",
  "date": null,
  "source": "用户提供第68场33手原始记录及官方成绩/精准对位截图；2026-12-08独立复核。用户明确确认第15手阿鬼小清碰碰胡为自摸。其余自摸手由原始逐手正向收益与三家支付规则交叉核验。",
  "rulesVersion": "老铁门国标麻将番种特供版",
  "pointsPerFan": 1,
  "officialScores": {
    "P001": 17,
    "P003": 28,
    "P004": 7,
    "P005": -52
  },
  "officialEatSummary": {
    "P001": {
      "eat": 17,
      "eaten": 0,
      "net": 17
    },
    "P003": {
      "eat": 30,
      "eaten": 2,
      "net": 28
    },
    "P004": {
      "eat": 13,
      "eaten": 6,
      "net": 7
    },
    "P005": {
      "eat": 0,
      "eaten": 52,
      "net": -52
    }
  },
  "officialDirections": [
    {
      "fromPlayerId": "P001",
      "toPlayerId": "P003",
      "points": 2
    },
    {
      "fromPlayerId": "P001",
      "toPlayerId": "P004",
      "points": 2
    },
    {
      "fromPlayerId": "P001",
      "toPlayerId": "P005",
      "points": 13
    },
    {
      "fromPlayerId": "P003",
      "toPlayerId": "P001",
      "points": -2
    },
    {
      "fromPlayerId": "P003",
      "toPlayerId": "P004",
      "points": 4
    },
    {
      "fromPlayerId": "P003",
      "toPlayerId": "P005",
      "points": 26
    },
    {
      "fromPlayerId": "P004",
      "toPlayerId": "P001",
      "points": -2
    },
    {
      "fromPlayerId": "P004",
      "toPlayerId": "P003",
      "points": -4
    },
    {
      "fromPlayerId": "P004",
      "toPlayerId": "P005",
      "points": 13
    },
    {
      "fromPlayerId": "P005",
      "toPlayerId": "P001",
      "points": -13
    },
    {
      "fromPlayerId": "P005",
      "toPlayerId": "P003",
      "points": -26
    },
    {
      "fromPlayerId": "P005",
      "toPlayerId": "P004",
      "points": -13
    }
  ],
  "hands": [
    {
      "number": 1,
      "raw": "老罗一个暗杠，升哥一个暗杠，阿鬼点老罗小清；老罗+6，升哥+6，阿鬼+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P001",
      "pattern": "混一色"
    },
    {
      "number": 2,
      "raw": "升哥两个全明杠，阿鬼点老罗一个明杠，阿鬼一个暗杠，阿鬼点升哥小清；升哥+6，阿鬼+10",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "混一色"
    },
    {
      "number": 3,
      "raw": "韬骏一个全明杠，阿鬼一个暗杠，阿鬼点升哥小清；韬骏+3，阿鬼+9",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "混一色"
    },
    {
      "number": 4,
      "raw": "老罗一个全明杠，韬骏一个全明杠，阿鬼点升哥小清对对胡；老罗+3，韬骏+3，阿鬼+4",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "混一色、碰碰胡"
    },
    {
      "number": 5,
      "raw": "老罗点升哥小清单钓将；老罗+4",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "混一色、单钓将"
    },
    {
      "number": 6,
      "raw": "升哥一个全明杠，阿鬼点升哥小清；升哥+3，阿鬼+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "混一色"
    },
    {
      "number": 7,
      "raw": "老罗一个暗杠，升哥点老罗一个明杠和点一个小清；老罗+6，升哥+4",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "discard",
      "discarderId": "P001",
      "pattern": "混一色"
    },
    {
      "number": 8,
      "raw": "升哥一个全明杠，阿鬼四朵花，老罗一个全明杠，老罗点升哥小清；升哥+3，阿鬼+3，老罗+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "混一色"
    },
    {
      "number": 9,
      "raw": "韬骏四朵花，韬骏屁胡；韬骏+9",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 10,
      "raw": "阿鬼一个全明杠，升哥点阿鬼大清；阿鬼+3，升哥+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "discard",
      "discarderId": "P003",
      "pattern": "清一色"
    },
    {
      "number": 11,
      "raw": "升哥四朵花，阿鬼屁胡；升哥+3，阿鬼+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 12,
      "raw": "韬骏点阿鬼小清；韬骏+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "discard",
      "discarderId": "P003",
      "pattern": "混一色"
    },
    {
      "number": 13,
      "raw": "老罗一个全明杠，韬骏一色三节高小清碰碰胡点老罗；老罗+3，韬骏+8",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "discard",
      "discarderId": "P001",
      "pattern": "一色三节高、混一色、碰碰胡"
    },
    {
      "number": 14,
      "raw": "升哥五朵花，韬骏一个全明杠，阿鬼一个全明杠，阿鬼小清自摸；升哥+6，韬骏+3，阿鬼+15",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "self",
      "discarderId": null,
      "pattern": "混一色"
    },
    {
      "number": 15,
      "raw": "韬骏一个暗杠和一个全明杠，升哥一个暗杠和一个全明杠，老罗一个全明杠，阿鬼一个全明杠，阿鬼小清对对胡；韬骏+9，升哥+9，老罗+3，阿鬼+18",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "self",
      "discarderId": null,
      "pattern": "混一色、碰碰胡"
    },
    {
      "number": 16,
      "raw": "阿鬼一个全明杠，阿鬼点升哥小清；阿鬼+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "混一色"
    },
    {
      "number": 17,
      "raw": "升哥点老罗小清；升哥+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "discard",
      "discarderId": "P001",
      "pattern": "混一色"
    },
    {
      "number": 18,
      "raw": "老罗七小对自摸；老罗+27",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "七小对"
    },
    {
      "number": 19,
      "raw": "韬骏屁胡；韬骏+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 20,
      "raw": "老罗门前清屁胡；老罗+9",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡、门前清"
    },
    {
      "number": 21,
      "raw": "韬骏2屁胡；韬骏+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 22,
      "raw": "老罗六朵花，韬骏点阿鬼小清对对胡；老罗+9，韬骏+4",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "discard",
      "discarderId": "P003",
      "pattern": "混一色、碰碰胡"
    },
    {
      "number": 23,
      "raw": "阿鬼小清自摸；阿鬼+12",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "self",
      "discarderId": null,
      "pattern": "混一色"
    },
    {
      "number": 24,
      "raw": "老罗屁胡；老罗+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 25,
      "raw": "老罗点阿鬼清龙，阿鬼一个全明杠；老罗+4，阿鬼+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "discard",
      "discarderId": "P003",
      "pattern": "清龙"
    },
    {
      "number": 26,
      "raw": "韬骏一个全明杠，韬骏点老罗小清；韬骏+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "discard",
      "discarderId": "P001",
      "pattern": "混一色"
    },
    {
      "number": 27,
      "raw": "升哥一个全明杠，韬骏点升哥小清；升哥+3，韬骏+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "混一色"
    },
    {
      "number": 28,
      "raw": "阿鬼四朵花，韬骏一个全明杠，升哥一个暗杠，流局；阿鬼+3，韬骏+3，升哥+6",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 29,
      "raw": "阿鬼四朵花，阿鬼点韬骏小清；阿鬼+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P004",
      "pattern": "混一色"
    },
    {
      "number": 30,
      "raw": "阿鬼一个全明杠，韬骏屁胡；阿鬼+3，韬骏+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 31,
      "raw": "阿鬼一个全明杠，韬骏一个全明杠，韬骏单钓将屁胡；阿鬼+3，韬骏+12",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡、单钓将"
    },
    {
      "number": 32,
      "raw": "老罗点升哥清龙；老罗+4",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "清龙"
    },
    {
      "number": 33,
      "raw": "老罗清龙自摸；老罗+15",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "清龙"
    }
  ]
},
  "MOAP0069": {
  "matchId": "MOAP0069",
  "date": null,
  "source": "用户提供第69场31手原始记录及官方成绩/精准对位截图；2026-12-08用户确认第10、25手均为一色三节高，保留原表笔误以供审计。第31手按用户批准的原表14番结算。",
  "rulesVersion": "老铁门国标麻将番种特供版",
  "pointsPerFan": 1,
  "officialScores": {
    "P001": 63,
    "P003": -22,
    "P004": -2,
    "P005": -39
  },
  "officialEatSummary": {
    "P001": {
      "eat": 63,
      "eaten": 0,
      "net": 63
    },
    "P003": {
      "eat": 13,
      "eaten": 35,
      "net": -22
    },
    "P004": {
      "eat": 13,
      "eaten": 15,
      "net": -2
    },
    "P005": {
      "eat": 0,
      "eaten": 39,
      "net": -39
    }
  },
  "officialDirections": [
    {
      "fromPlayerId": "P001",
      "toPlayerId": "P003",
      "points": 28
    },
    {
      "fromPlayerId": "P001",
      "toPlayerId": "P004",
      "points": 15
    },
    {
      "fromPlayerId": "P001",
      "toPlayerId": "P005",
      "points": 20
    },
    {
      "fromPlayerId": "P003",
      "toPlayerId": "P001",
      "points": -28
    },
    {
      "fromPlayerId": "P003",
      "toPlayerId": "P004",
      "points": -7
    },
    {
      "fromPlayerId": "P003",
      "toPlayerId": "P005",
      "points": 13
    },
    {
      "fromPlayerId": "P004",
      "toPlayerId": "P001",
      "points": -15
    },
    {
      "fromPlayerId": "P004",
      "toPlayerId": "P003",
      "points": 7
    },
    {
      "fromPlayerId": "P004",
      "toPlayerId": "P005",
      "points": 6
    },
    {
      "fromPlayerId": "P005",
      "toPlayerId": "P001",
      "points": -20
    },
    {
      "fromPlayerId": "P005",
      "toPlayerId": "P003",
      "points": -6
    },
    {
      "fromPlayerId": "P005",
      "toPlayerId": "P004",
      "points": -13
    }
  ],
  "hands": [
    {
      "number": 1,
      "raw": "老罗一个全明杠，阿鬼一个全明杠，韬骏一个全明杠，流局；老罗+3，阿鬼+3，韬骏+3",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 2,
      "raw": "阿鬼点韬骏清龙小清；阿鬼+5",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P004",
      "pattern": "清龙、混一色"
    },
    {
      "number": 3,
      "raw": "韬骏一个全明杠，升哥点老罗小清；韬骏+3，升哥+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "discard",
      "discarderId": "P001",
      "pattern": "混一色"
    },
    {
      "number": 4,
      "raw": "韬骏四朵花，韬骏一个暗杠，老罗清龙自摸；韬骏+9，老罗+15",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "清龙"
    },
    {
      "number": 5,
      "raw": "老罗点阿鬼一个明杠，老罗清龙自摸；老罗+16",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "清龙"
    },
    {
      "number": 6,
      "raw": "升哥屁胡金钩钩；升哥+9",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡、单钓将"
    },
    {
      "number": 7,
      "raw": "流局；",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 8,
      "raw": "韬骏四朵花，老罗小清自摸；韬骏+3，老罗+12",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "混一色"
    },
    {
      "number": 9,
      "raw": "阿鬼一个全明杠，升哥两个全明杠，流局；阿鬼+3，升哥+6",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 10,
      "raw": "老罗四朵花，阿鬼一色三步高大清对对胡点升哥；老罗+3，阿鬼+8",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "一色三节高、清一色、碰碰胡"
    },
    {
      "number": 11,
      "raw": "升哥点老罗小清；升哥+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "discard",
      "discarderId": "P001",
      "pattern": "混一色"
    },
    {
      "number": 12,
      "raw": "韬骏一个全明杠，韬骏点升哥一个杠，升哥点韬骏清龙小清；韬骏+4，升哥+5",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "discard",
      "discarderId": "P004",
      "pattern": "清龙、混一色"
    },
    {
      "number": 13,
      "raw": "韬骏两个全明杠，阿鬼七小对自摸；韬骏+6，阿鬼+27",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "self",
      "discarderId": null,
      "pattern": "七小对"
    },
    {
      "number": 14,
      "raw": "老罗点阿鬼大清；老罗+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "discard",
      "discarderId": "P003",
      "pattern": "清一色"
    },
    {
      "number": 15,
      "raw": "升哥一个全明杠，老罗点升哥一个明杠，阿鬼点升哥小清；升哥+3，老罗+1，阿鬼+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "混一色"
    },
    {
      "number": 16,
      "raw": "韬骏屁胡；韬骏+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 17,
      "raw": "升哥七小对自摸；升哥+27",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "self",
      "discarderId": null,
      "pattern": "七小对"
    },
    {
      "number": 18,
      "raw": "老罗一个全明杠，老罗点阿鬼大清；老罗+9",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "discard",
      "discarderId": "P003",
      "pattern": "清一色"
    },
    {
      "number": 19,
      "raw": "老罗四朵花，韬骏一个全明杠，流局；老罗+3，韬骏+3",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 20,
      "raw": "升哥四朵花，升哥一个全明杠，阿鬼一个全明杠，韬骏点老罗一个明杠，韬骏点升哥小清；升哥+6，阿鬼+3，韬骏+4",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "混一色"
    },
    {
      "number": 21,
      "raw": "韬骏又屁胡；韬骏+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 22,
      "raw": "升哥四朵花，阿鬼点升哥小清金钩钩；升哥+3，阿鬼+4",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "混一色、单钓将"
    },
    {
      "number": 23,
      "raw": "老罗一个全明杠，阿鬼点韬骏小清；老罗+3，阿鬼+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P004",
      "pattern": "混一色"
    },
    {
      "number": 24,
      "raw": "老罗小清对对胡，升哥点老罗一个杠；老罗+15，升哥+1",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "混一色、碰碰胡"
    },
    {
      "number": 25,
      "raw": "老罗四朵花，韬骏点升哥一色三步高对对胡小清；老罗+3，韬骏+8",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "一色三节高、碰碰胡、混一色"
    },
    {
      "number": 26,
      "raw": "阿鬼小清自摸；阿鬼+12",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "self",
      "discarderId": null,
      "pattern": "混一色"
    },
    {
      "number": 27,
      "raw": "老罗点韬骏七小对；老罗+8",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "discard",
      "discarderId": "P004",
      "pattern": "七小对"
    },
    {
      "number": 28,
      "raw": "韬骏再屁胡；韬骏+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 29,
      "raw": "老罗点升哥小三元碰碰胡小清金钩钩；老罗+19",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "discard",
      "discarderId": "P005",
      "pattern": "小三元、碰碰胡、混一色、单钓将"
    },
    {
      "number": 30,
      "raw": "韬骏四朵花，老罗点阿鬼大清；韬骏+3，老罗+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "discard",
      "discarderId": "P003",
      "pattern": "清一色"
    },
    {
      "number": 31,
      "raw": "韬骏点阿鬼一色四节高大清碰碰胡；韬骏+14",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "discard",
      "discarderId": "P003",
      "pattern": "一色四节高、清一色、碰碰胡"
    }
  ]
},
  "MOAP0070": {
  "matchId": "MOAP0070",
  "date": "2026-08-20",
  "source": "用户提供第70场33手接龙及原系统成绩、12格精准对位截图；第4手按用户最新确认恢复三色同顺自摸，第13手确认花龙（不计屁胡），第31手确认流局。原接龙没有标注逐手正向收益；收益由规则计算。",
  "rulesVersion": "老铁门国标麻将番种特供版",
  "pointsPerFan": 1,
  "officialScores": {
    "P001": 44,
    "P002": -27,
    "P003": 1,
    "P004": -18
  },
  "officialDirections": [
    {
      "fromPlayerId": "P001",
      "toPlayerId": "P002",
      "points": 19
    },
    {
      "fromPlayerId": "P001",
      "toPlayerId": "P003",
      "points": 11
    },
    {
      "fromPlayerId": "P001",
      "toPlayerId": "P004",
      "points": 14
    },
    {
      "fromPlayerId": "P002",
      "toPlayerId": "P001",
      "points": -19
    },
    {
      "fromPlayerId": "P002",
      "toPlayerId": "P003",
      "points": -7
    },
    {
      "fromPlayerId": "P002",
      "toPlayerId": "P004",
      "points": -1
    },
    {
      "fromPlayerId": "P003",
      "toPlayerId": "P001",
      "points": -11
    },
    {
      "fromPlayerId": "P003",
      "toPlayerId": "P002",
      "points": 7
    },
    {
      "fromPlayerId": "P003",
      "toPlayerId": "P004",
      "points": 5
    },
    {
      "fromPlayerId": "P004",
      "toPlayerId": "P001",
      "points": -14
    },
    {
      "fromPlayerId": "P004",
      "toPlayerId": "P002",
      "points": 1
    },
    {
      "fromPlayerId": "P004",
      "toPlayerId": "P003",
      "points": -5
    }
  ],
  "hands": [
    {
      "number": 1,
      "raw": "阿鬼四朵花，老罗点陈丰小清",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "discard",
      "discarderId": "P002",
      "pattern": "混一色"
    },
    {
      "number": 2,
      "raw": "阿鬼，韬骏，老罗均一个全明杠，流局",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 3,
      "raw": "韬骏一个全明杠，韬骏屁胡",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 4,
      "raw": "陈丰四朵花，陈丰三色同顺屁胡",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P002",
      "method": "self",
      "discarderId": null,
      "pattern": "三色同顺、自摸",
      "confirmedCorrection": "用户最新确认恢复三色同顺2番、自摸1番；原花上屁胡更正撤销，胡牌仍为3番"
    },
    {
      "number": 5,
      "raw": "韬骏一个全明杠，阿鬼五朵花，韬骏屁胡",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 6,
      "raw": "陈丰一个全明杠，阿鬼一个全明杠，阿鬼屁胡",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 7,
      "raw": "陈丰，阿鬼，韬骏均一个全明杠，陈丰屁胡",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P002",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 8,
      "raw": "阿鬼一个全明杠，陈丰屁胡",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P002",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 9,
      "raw": "韬骏一个全明杠，阿鬼一个全明杠，阿鬼点老罗大清金钩钩",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P001",
      "pattern": "清一色、单钓将"
    },
    {
      "number": 10,
      "raw": "阿鬼一个全明杠，一个暗杠，阿鬼点老罗一个明杠，流局",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 11,
      "raw": "陈丰一个全明杠，阿鬼点韬骏小清",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P004",
      "pattern": "混一色"
    },
    {
      "number": 12,
      "raw": "陈丰一个全明杠，陈丰屁胡，韬骏点阿鬼一个明杠",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P002",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 13,
      "raw": "韬骏花龙屁胡",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "花龙",
      "confirmedCorrection": "花龙自摸，不计屁胡"
    },
    {
      "number": 14,
      "raw": "韬骏一个全明杠，一个暗杠，陈丰屁胡",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P002",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 15,
      "raw": "阿鬼一个全明杠，老罗金钩钩屁胡",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡、单钓将"
    },
    {
      "number": 16,
      "raw": "阿鬼点陈丰小清",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P002",
      "pattern": "混一色"
    },
    {
      "number": 17,
      "raw": "韬骏一个全明杠，陈丰四朵花，陈丰一个全明杠，陈丰花上屁胡",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P002",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡、花上胡"
    },
    {
      "number": 18,
      "raw": "韬骏门前清屁胡",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡、门前清"
    },
    {
      "number": 19,
      "raw": "韬骏一个全明杠，老罗七小对自摸",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "七小对"
    },
    {
      "number": 20,
      "raw": "阿鬼一个暗杠，韬骏屁胡",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 21,
      "raw": "陈丰一个全明杠，韬骏屁胡",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 22,
      "raw": "陈丰，阿鬼，韬骏均一个全明杠，老罗十三幺自摸",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "十三幺"
    },
    {
      "number": 23,
      "raw": "阿鬼屁胡",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 24,
      "raw": "流局",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 25,
      "raw": "阿鬼清龙小清自摸",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "self",
      "discarderId": null,
      "pattern": "清龙、混一色"
    },
    {
      "number": 26,
      "raw": "阿鬼四朵花，阿鬼点陈丰小清，陈丰两个全明杠，老罗两个全明杠",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P002",
      "pattern": "混一色"
    },
    {
      "number": 27,
      "raw": "韬骏屁胡",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 28,
      "raw": "阿鬼点韬骏小清",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P004",
      "pattern": "混一色"
    },
    {
      "number": 29,
      "raw": "阿鬼一个全明杠，老罗一个全明杠，韬骏点老罗清龙",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "discard",
      "discarderId": "P001",
      "pattern": "清龙"
    },
    {
      "number": 30,
      "raw": "陈丰点老罗小清",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P002",
      "method": "discard",
      "discarderId": "P001",
      "pattern": "混一色"
    },
    {
      "number": 31,
      "raw": "老罗五朵花，老罗点阿鬼一个明杠",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": "",
      "confirmedCorrection": "流局"
    },
    {
      "number": 32,
      "raw": "韬骏一个全明杠，陈丰屁胡",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P002",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 33,
      "raw": "阿鬼一个全明杠，老罗碰碰胡自摸",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "碰碰胡"
    }
  ]
},
  "MOAP0071": {
  "matchId": "MOAP0071",
  "date": null,
  "source": "用户提供第71场33手原始记录与正式成绩、对位截图；用户确认第3手老罗原标注18分应为15分，第21手为门前清屁胡自摸。保留原始标注与确认修正。",
  "rulesVersion": "老铁门国标麻将番种特供版",
  "pointsPerFan": 1,
  "officialScores": {
    "P001": -52,
    "P003": 10,
    "P004": 30,
    "P005": 12
  },
  "officialDirections": [
    {
      "fromPlayerId": "P001",
      "toPlayerId": "P003",
      "points": -10
    },
    {
      "fromPlayerId": "P001",
      "toPlayerId": "P004",
      "points": -27
    },
    {
      "fromPlayerId": "P001",
      "toPlayerId": "P005",
      "points": -15
    },
    {
      "fromPlayerId": "P003",
      "toPlayerId": "P001",
      "points": 10
    },
    {
      "fromPlayerId": "P003",
      "toPlayerId": "P004",
      "points": -4
    },
    {
      "fromPlayerId": "P003",
      "toPlayerId": "P005",
      "points": 4
    },
    {
      "fromPlayerId": "P004",
      "toPlayerId": "P001",
      "points": 27
    },
    {
      "fromPlayerId": "P004",
      "toPlayerId": "P003",
      "points": 4
    },
    {
      "fromPlayerId": "P004",
      "toPlayerId": "P005",
      "points": -1
    },
    {
      "fromPlayerId": "P005",
      "toPlayerId": "P001",
      "points": 15
    },
    {
      "fromPlayerId": "P005",
      "toPlayerId": "P003",
      "points": -4
    },
    {
      "fromPlayerId": "P005",
      "toPlayerId": "P004",
      "points": 1
    }
  ],
  "hands": [
    {
      "number": 1,
      "raw": "韬骏四朵花，老罗一个全明杠，升哥小清自摸；韬骏+3，老罗+3，升哥+12",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "self",
      "discarderId": null,
      "pattern": "混一色"
    },
    {
      "number": 2,
      "raw": "阿鬼屁胡；阿鬼+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 3,
      "raw": "升哥一个全明杠，老罗小清自摸碰碰胡；升哥+3，老罗+18",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "混一色、碰碰胡",
      "confirmedCorrection": "老罗胡牌正向收益15分，原表18分有误"
    },
    {
      "number": 4,
      "raw": "韬骏一个全明杠，老罗点阿鬼清龙；韬骏+3，老罗+4",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "discard",
      "discarderId": "P003",
      "pattern": "清龙"
    },
    {
      "number": 5,
      "raw": "老罗一个全明杠，升哥点阿鬼一个明杠，流局；老罗+3，升哥+1",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 6,
      "raw": "韬骏一个暗杠，升哥一个全明杠，流局；韬骏+6，升哥+3",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 7,
      "raw": "韬骏一个全明杠，阿鬼点韬骏大清一色三节高；韬骏+3，阿鬼+7",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "discard",
      "discarderId": "P004",
      "pattern": "一色三节高、清一色"
    },
    {
      "number": 8,
      "raw": "升哥一个全明杠，阿鬼清龙自摸；升哥+3，阿鬼+15",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "self",
      "discarderId": null,
      "pattern": "清龙"
    },
    {
      "number": 9,
      "raw": "阿鬼五朵花，韬骏两个全明杠，流局；阿鬼+6，韬骏+6",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 10,
      "raw": "韬骏四朵花，韬骏屁胡；韬骏+9",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 11,
      "raw": "韬骏点阿鬼小清；韬骏+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "discard",
      "discarderId": "P003",
      "pattern": "混一色"
    },
    {
      "number": 12,
      "raw": "韬骏四朵花，韬骏一个全明杠，老罗屁胡；韬骏+6，老罗+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 13,
      "raw": "升哥点老罗小清；升哥+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "discard",
      "discarderId": "P001",
      "pattern": "混一色"
    },
    {
      "number": 14,
      "raw": "韬骏四朵花，阿鬼一个暗杠，阿鬼花龙自摸；韬骏+3，阿鬼+15",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "self",
      "discarderId": null,
      "pattern": "花龙"
    },
    {
      "number": 15,
      "raw": "升哥一个全明杠，韬骏屁胡；升哥+3，韬骏+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 16,
      "raw": "阿鬼点老罗一个明杠，阿鬼碰碰胡自摸；阿鬼+10",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "self",
      "discarderId": null,
      "pattern": "碰碰胡"
    },
    {
      "number": 17,
      "raw": "升哥一个全明杠，阿鬼一个全明杠，老罗点阿鬼大清；升哥+3，阿鬼+3，老罗+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P001",
      "method": "discard",
      "discarderId": "P003",
      "pattern": "清一色"
    },
    {
      "number": 18,
      "raw": "韬骏一个全明杠，韬骏屁胡；韬骏+9",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 19,
      "raw": "韬骏点阿鬼小清1；韬骏+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "discard",
      "discarderId": "P003",
      "pattern": "混一色"
    },
    {
      "number": 20,
      "raw": "阿鬼五朵花，阿鬼一个全明杠，升哥大清自摸；阿鬼+9，升哥+21",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "self",
      "discarderId": null,
      "pattern": "清一色"
    },
    {
      "number": 21,
      "raw": "韬骏门前清自摸；韬骏+9",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡、门前清",
      "confirmedCorrection": "门前清屁胡自摸"
    },
    {
      "number": 22,
      "raw": "阿鬼四朵花，韬骏屁胡；阿鬼+3，韬骏+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 23,
      "raw": "升哥小清自摸；升哥+12",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "self",
      "discarderId": null,
      "pattern": "混一色"
    },
    {
      "number": 24,
      "raw": "升哥一个暗杠，韬骏屁胡，阿鬼一个全明杠；升哥+6，韬骏+6，阿鬼+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "屁胡"
    },
    {
      "number": 25,
      "raw": "升哥四朵花，韬骏大清自摸；升哥+3，韬骏+21",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "self",
      "discarderId": null,
      "pattern": "清一色"
    },
    {
      "number": 26,
      "raw": "升哥四朵花，流局；升哥+3",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 27,
      "raw": "韬骏一个全明杠，老罗四朵花，老罗一个暗杠，流局；韬骏+3，老罗+9",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 28,
      "raw": "阿鬼一个全明杠，升哥一个全明杠，老罗一个全明杠，流局；阿鬼+3，升哥+3，老罗+3",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 29,
      "raw": "韬骏一个全明杠，升哥一个全明杠，阿鬼点老罗一个明杠，流局；韬骏+3，升哥+3，阿鬼+1",
      "sitOutId": null,
      "outcome": "draw",
      "winnerId": null,
      "method": null,
      "discarderId": null,
      "pattern": ""
    },
    {
      "number": 30,
      "raw": "韬骏四朵花，阿鬼大清自摸；韬骏+3，阿鬼+21",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P003",
      "method": "self",
      "discarderId": null,
      "pattern": "清一色"
    },
    {
      "number": 31,
      "raw": "韬骏点老罗大清；韬骏+6",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P004",
      "method": "discard",
      "discarderId": "P001",
      "pattern": "清一色"
    },
    {
      "number": 32,
      "raw": "升哥点韬骏小清，老罗一个全明杠；升哥+3，老罗+3",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "discard",
      "discarderId": "P004",
      "pattern": "混一色"
    },
    {
      "number": 33,
      "raw": "韬骏四朵花，升哥点韬骏七小对；韬骏+3，升哥+8",
      "sitOutId": null,
      "outcome": "win",
      "winnerId": "P005",
      "method": "discard",
      "discarderId": "P004",
      "pattern": "七小对"
    }
  ]
}
});
