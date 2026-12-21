// MOAP 74–80: original user notes, explicitly confirmed amendments, and independently replayable events.
import { REGISTERED_FAN_VALUES } from "./hand-settlement.js";
const aliases={L:"P001",C:"P002",G:"P003",W:"P004",S:"P005"};
const fanTable={a4:["一色四步高",8],e3:["一色三同顺",6],p:["屁胡",1],z:["自摸",1],m:["混一色",3],m1:["混一色",1],q:["清一色",6],q1:["清一色",1],d:["清龙",4],d1:["清龙",1],b:["碰碰胡",2],b1:["碰碰胡",1],j:["单钓将",1],k:["七小对",8],h:["门前清",1],t:["杠上开花",1],y:["海底捞月",1],f:["花龙",2],sc:["三色同顺",REGISTERED_FAN_VALUES["三色同顺"]],v:["花上胡",1],n:["混幺九",8],s:["一色三步高",4],s1:["一色三步高",1],e1:["一色三节高",1],x:["一色四节高",12],a:["小三元",16]};
const source={
  "74": [
    "LCGW",
    [
      [
        0,
        15,
        18,
        32
      ],
      [
        -15,
        0,
        3,
        -8
      ],
      [
        -18,
        -3,
        0,
        -6
      ],
      [
        -32,
        8,
        6,
        0
      ]
    ],
    "WUp+h+z|韬骏门前清屁胡\nGK1 CUp+z|阿鬼一个全明杠，陈丰屁胡\nLK1 WUp+z|老罗一个全明杠，韬骏屁胡\nGK1 GUp+z|阿鬼一个全明杠，阿鬼屁胡\nGUm+z|阿鬼小清自摸\nWUp+z|韬骏屁胡\nCA1 LUk+z|陈丰一个暗杠，老罗七小对自摸\nGH5 WUp+j+z WK1|阿鬼五朵花，韬骏金钩钩屁胡，韬骏一个全明杠\nCDG LUp+z|陈丰点阿鬼一个明杠，老罗屁胡\nLPGq+s1 WPGk|老罗点阿鬼大清一色三步高，韬骏点阿鬼七小对，阿鬼一炮双响\nGK2 CPGq|阿鬼两个全明杠，陈丰点阿鬼大清\nLK1 GK1 WUp+z|老罗一个全明杠，阿鬼一个全明杠，韬骏屁胡\nCK1 CUb+z|陈丰一个全明杠，陈丰碰碰胡自摸\nCK1 WPCm|陈丰一个全明杠，韬骏点陈丰小清\nCK1 LH4 WUp+z|陈丰一个全明杠，老罗四朵花，韬骏屁胡\nCUp+z|陈丰屁胡\nGPWm|阿鬼点韬骏小清\nGH4 CUp+z|阿鬼四朵花，陈丰屁胡\nGH4 GK1 LPWq|阿鬼四朵花，阿鬼一个全明杠，老罗点韬骏大清\nWA1 LK1|韬骏一个暗杠，老罗一个全明杠，流局\nGK1 LH6 LPWk|阿鬼一个全明杠，老罗六朵花，老罗点韬骏七小对\nLUp+z|老罗屁胡\nWK2|韬骏两个全明杠，流局\nCPWm|陈丰点韬骏小清\nWPCm|韬骏点陈丰小清\nGK1 LPWk|阿鬼一个全明杠，老罗点韬骏七小对\nLUk+z|老罗七小对自摸"
  ],
  "75": [
    "LCGWS",
    [
      [
        0,
        -24,
        -10,
        -9,
        -7
      ],
      [
        24,
        0,
        25,
        28,
        18
      ],
      [
        10,
        -25,
        0,
        -2,
        -15
      ],
      [
        9,
        -28,
        2,
        0,
        -8
      ],
      [
        7,
        -18,
        15,
        8,
        0
      ]
    ],
    "L:GK1 WH4 CPSm|阿鬼一个全明杠，韬骏四朵花，陈丰点升哥小清，老罗场外\nC:SK1 GK1 SPLm|升哥一个全明杠，阿鬼一个全明杠，升哥点老罗小清，陈丰场外\nS:GPLd|阿鬼点老罗清龙，升哥场外\nS:LK1 CUp+z|老罗一个全明杠，陈丰屁胡，升哥场外\nS:LK2 CUq+j+z|老罗两个全明杠，陈丰大清金钩钩自摸，升哥场外\nC:SK2 WK1|升哥两个全明杠，韬骏一个全明杠，流局，陈丰场外\nC:SUq+z|升哥大清自摸，陈丰场外\nS:GA1 GH4 WUp+z|阿鬼一个暗杠，阿鬼四朵花，韬骏屁胡，升哥场外\nW:LPSq|老罗点升哥大清，韬骏场外\nL:CUq+z|陈丰大清自摸，老罗场外\nC:SA1 LK1 WUp+z|升哥一个暗杠，老罗一个全明杠，韬骏屁胡，陈丰场外\nW:GK1 LUp+z|阿鬼一个全明杠，老罗屁胡，韬骏场外\nL:SUm+z|升哥小清自摸屁胡，老罗场外\nS:LK1 GPLk|老罗一个全明杠，阿鬼点老罗七小对，升哥场外\nG:LH4 WK1 WPLm|老罗四朵花，韬骏一个全明杠，韬骏点老罗小清，阿鬼场外\nW:LH4 GPSd+m1|老罗四朵花，阿鬼点升哥清龙小清\nG:WK1 WPCb+j|韬骏一个全明杠，韬骏点陈丰金钩钩碰碰胡，阿鬼场外\nW:CUp+j+z|陈丰金钩钩屁胡，韬骏场外\nC:SA1 GH4 WK1|升哥一个暗杠，阿鬼四朵花，韬骏一个全明杠，流局，陈丰场外\nC:WK1 WA1 SPGd+m1|韬骏一个全明杠，韬骏一个暗杠，升哥点清龙小清，陈丰场外\nS:CUq+z CH6|陈丰大清自摸，陈丰六朵花，升哥场外\nC:GPWm WK1 SK1|阿鬼点韬骏小清，韬骏一个全明杠，升哥一个全明杠，陈丰场外\nG:CUk+z|陈丰七小对自摸，阿鬼场外"
  ],
  "76": [
    "LCGWS",
    [
      [
        0,
        -2,
        11,
        2,
        15
      ],
      [
        2,
        0,
        3,
        1,
        2
      ],
      [
        -11,
        -3,
        0,
        5,
        0
      ],
      [
        -2,
        -1,
        -5,
        0,
        -2
      ],
      [
        -15,
        -2,
        0,
        2,
        0
      ]
    ],
    "C:GPSm LK1|阿鬼点升哥小清，老罗一个全明杠，陈丰场外\nG:CUp+z|陈丰屁胡，阿鬼场外\nC:LUp+z|老罗屁胡，陈丰场外\nL:GA1 GUp+z|阿鬼一个暗杠，阿鬼屁胡，老罗场外\nG:WA1 LK1 SPWm|韬骏一个暗杠，老罗一个全明杠，升哥点韬骏小清，阿鬼场外\nS:WA1 LH5 GUd+m1+z|韬骏一个暗杠，老罗五朵花，阿鬼清龙小清自摸，升哥场外\nG:LPSd+m1|老罗点升哥清龙小清，阿鬼场外\nL:CUm+z WH4 WK1|陈丰小清自摸，韬骏四朵花，韬骏一个全明杠，老罗场外\nC:LK1 WUp+z|老罗一个全明杠，韬骏屁胡，陈丰场外\nW:CUf+h+z SK1|陈丰门前清花龙屁胡，升哥一个全明杠，韬骏场外\nC:WK1 LUp+z|韬骏一个全明杠，老罗屁胡，陈丰场外\nL:SPWk|升哥点韬骏七小对，老罗场外\nS:CUp+h+z|陈丰门前清屁胡，升哥场外\nC:GK1|阿鬼一个全明杠，流局，陈丰场外\nC:WUm+j+y+z SH4|韬骏小清金钩钩海底捞自摸，升哥四朵花，陈丰场外\nW:LK1 SA1|老罗一个全明杠，升哥一个暗杠，流局，韬骏场外\nW:SUm+b1+z|升哥小清自摸，韬骏场外\nS:GK1 CH4 CK1 CPGm|阿鬼一个全明杠，陈丰四朵花，陈丰一个全明杠，陈丰点阿鬼小清，升哥场外\nC:LK1 LA1 LUn+z|老罗一个全明杠，一个暗杠，老罗混幺九自摸，陈丰场外\nL:CUp+z|陈丰屁胡，老罗场外\nC:LDS SA1 GH4 GK1 GUp+y+z|老罗点升哥一个明杠，升哥一个暗杠，阿鬼四朵花，阿鬼一个全明杠，阿鬼海底捞屁胡自摸，陈丰场外\nG:CA1 WK2 WUb+t+z|陈丰一个暗杠，韬骏两个全明杠，韬骏碰碰胡杠上自摸，阿鬼场外\nW:GA1 LK1 LPCm|阿鬼一个暗杠，老罗一个全明杠，老罗点陈丰小清，韬骏场外\nL:SK1 SPWm|升哥一个全明杠，升哥点韬骏小清，老罗场外\nS:LUd+h+z|老罗门前清清龙自摸，升哥场外\nL:GK1 CK1 SUm+z|阿鬼一个全明杠，陈丰一个全明杠，升哥小清自摸，老罗场外\nS:WH5 GUp+z|韬骏五朵花，阿鬼屁胡，升哥场外\nG:SDL WK1 WPLm|升哥点老罗一个明杠，韬骏一个全明杠，韬骏点老罗小清，阿鬼场外\nW:CPLm|陈丰点老罗小清，韬骏场外"
  ],
  "77": [
    "LCGWS",
    [
      [
        0,
        4,
        -14,
        25,
        29
      ],
      [
        -4,
        0,
        -8,
        10,
        11
      ],
      [
        14,
        8,
        0,
        14,
        30
      ],
      [
        -25,
        -10,
        -14,
        0,
        1
      ],
      [
        -29,
        -11,
        -30,
        -1,
        0
      ]
    ],
    "C:LH4 SDW|老罗四朵花，升哥点韬骏一个明杠，流局，陈丰场外\nC:GH4 GK1 LUq+z|阿鬼四朵花，阿鬼一个全明杠，老罗大清自摸，陈丰场外\nL:CH4 SA1 GUp+j+z|陈丰四朵花，升哥一个暗杠，阿鬼金钩钩屁胡，老罗场外\nG:CK1 LH5 LK1 LUp+z|陈丰一个全明杠，老罗五朵花，老罗一个全明杠，老罗屁胡，阿鬼场外\nL:CUp+z|陈丰屁胡，老罗场外\nC:GH4 GPLq|阿鬼四朵花，阿鬼点老罗大清，陈丰场外\nG:CK1 SUp+v+z|陈丰一个全明杠，升哥花上屁胡，阿鬼场外\nS:LUf+z|老罗花龙屁胡，升哥场外\nL:GUp+z|阿鬼屁胡，老罗场外\nG:CUp+h+z|陈丰门前清屁胡，阿鬼场外\nC:WUp+z|韬骏屁胡，陈丰场外\nW:GH5 GA1 CK1 GUp+z|阿鬼五朵花，阿鬼一个暗杠，陈丰一个全明杠，阿鬼屁胡，韬骏场外\nG:SPCm|升哥点陈丰小清，阿鬼场外\nS:GH5 GK1 CK1 LK2 LUp+j+z|阿鬼五朵花，阿鬼一个全明杠，陈丰一个全明杠，老罗两个全明杠，老罗金钩钩屁胡，升哥场外\nL:SK1 SPWm|升哥一个全明杠，升哥点韬骏小清，老罗场外\nS:GPLm+h|阿鬼点老罗门前清小清，升哥场外\nG:WA1 SK1 LK1 CK1 CUp+z|韬骏一个暗杠，升哥一个全明杠，老罗一个全明杠，陈丰一个全明杠，陈丰屁胡，阿鬼场外\nC:LK1 WPGm|老罗一个全明杠，韬骏点阿鬼小清，陈丰场外\nW:CUp+z|陈丰屁胡，韬骏场外\nC:GK1 SK1 WK2 GUq+j+b1+z|阿鬼一个全明杠，升哥一个全明杠，韬骏两个全明杠，阿鬼大清金钩钩碰碰胡自摸，陈丰场外\nG:WK1 CUp+z|韬骏一个全明杠，陈丰屁胡，阿鬼场外\nC:GUp+z|阿鬼屁胡，陈丰场外\nG:LUp+z|老罗屁胡，阿鬼场外\nL:WUp+z|韬骏屁胡，老罗场外\nW:LUm+z|老罗小清自摸，韬骏场外\nL:CA1 GK1 SH4 SK1 SDG|陈丰一个暗杠，阿鬼一个全明杠，升哥四朵花，升哥一个全明杠，升哥点阿鬼一个杠，流局，老罗场外\nL:CK1 SUp+z|陈丰一个全明杠，升哥屁胡，老罗场外\nS:GH4 GK2 WK1 CUp+z|阿鬼四朵花，阿鬼两个全明杠，韬骏一个全明杠，陈丰屁胡，升哥场外\nC:LUk+z|老罗七小对自摸，陈丰场外\nL:WUp+z|韬骏屁胡，老罗场外1\nW:CPSm|陈丰点升哥小清，韬骏场外\nC:GK1 GH4 LK1 GPLd|阿鬼一个全明杠，阿鬼四朵花，老罗一个，阿鬼点老罗清龙，陈丰场外\nG:CK1 LUp+z|陈丰一个全明杠，老罗屁胡，阿鬼场外\nL:WK1 GPSk|韬骏一个全明杠，阿鬼点升哥七小对，老罗场外\nG:WUp+j+z|韬骏金钩钩屁胡，阿鬼场外\nW:GUp+z|阿鬼屁胡，韬骏场外\nG:LK1 CUp+z|老罗一个全明杠，陈丰屁胡，阿鬼场外\nC:WUp+z|韬骏屁胡，陈丰场外1"
  ],
  "78": [
    "LCGW",
    [
      [
        0,
        -35,
        11,
        -23
      ],
      [
        35,
        0,
        29,
        19
      ],
      [
        -11,
        -29,
        0,
        -27
      ],
      [
        23,
        -19,
        27,
        0
      ]
    ],
    "LK1 WUp+z|老罗一个全明杠，韬骏屁胡\nLUk+z|老罗七小对自摸\nWK1 WUp+z|韬骏一个全明杠，韬骏屁胡\nGK1 CUp+z|阿鬼一个全明杠，陈丰屁胡\nGK1 CDL CA1 LPGq|阿鬼一个全明杠，陈丰点老罗一个明杠，陈丰一个暗杠，老罗点阿鬼大清\nWH6 LPCm|韬骏六朵花，老罗点陈丰小清\nCK1 CUp+z|陈丰一个全明杠，陈丰屁胡\nCK1 CUp+z LK1|陈丰一个全明杠，陈丰屁胡，老罗一个全明杠\nGPWd|阿鬼点韬骏清龙\nLH4 WK2 CUp+z|老罗四朵花，韬骏两个全明杠，陈丰屁胡\nCH4 GA1 GK1 GUp+z|陈丰四朵花，阿鬼一个暗杠，阿鬼一个全明杠，阿鬼屁胡\nCUp+z|陈丰屁胡\nWUp+z|韬骏屁胡\nCK1 WPGk|陈丰一个全明杠，韬骏点阿鬼七小对\nWA1 WUp+z LH5 CK1|韬骏一个暗杠，韬骏屁胡，老罗五朵花，陈丰一个全明杠\nLH5 WUp+z|老罗五朵花，韬骏屁胡\nLH5 CUp+z|老罗五朵花，陈丰屁胡\nWPLq|韬骏点老罗大清\nCUp+z|陈丰屁胡1\nCH4 WK1 GUb+z|陈丰四朵花，韬骏一个全明杠，阿鬼碰碰胡自摸\nGK1 WK1 WUp+z|阿鬼一个全明杠，韬骏一个全明杠，韬骏屁胡\nLK1 CDL GH4 GPCd+j+m1|老罗一个全明杠，陈丰点老罗一个明杠，阿鬼四朵花，阿鬼点陈丰金钩钩清龙小清\nCUp+z|陈丰屁胡2\nCH5 CK2 GK1 WUk+y+z|陈丰五朵花，陈丰两个全明杠，阿鬼一个全明杠，韬骏海底捞七小对自摸\nCUk+z|陈丰七小对自摸\nLUp+z|老罗屁胡\nWUp+z WK1 WDG|韬骏屁胡1\nGK1 CUx+b1+z|阿鬼一个全明杠，陈丰一色四节高碰碰胡自摸\nGPCm|阿鬼点陈丰小清\nGPCm|阿鬼点陈丰小清1\nCUp+z|陈丰屁胡3\nLH4 GK1 WK1 CK1 CA1|老罗四朵花，阿鬼一个全明杠，韬骏一个全明杠，陈丰一个全明杠，陈丰一个暗杠，流局\nLK2 WUb+z|老罗两个全明杠，韬骏碰碰胡自摸\nCUp+z|陈丰屁胡4\nCUp+z|陈丰屁胡5\nWA1 GUm+z|韬骏一个暗杠，阿鬼小清自摸"
  ],
  "79": [
    "LCGWS",
    [
      [
        0,
        4,
        0,
        -4,
        -4
      ],
      [
        -4,
        0,
        1,
        -14,
        1
      ],
      [
        0,
        -1,
        0,
        -24,
        1
      ],
      [
        4,
        14,
        24,
        0,
        -11
      ],
      [
        4,
        -1,
        -1,
        11,
        0
      ]
    ],
    "C:GK1 WK1 GPLm|阿鬼一个全明杠，韬骏一个全明杠，阿鬼点老罗小清，陈丰场外\nC:GUp+z|阿鬼屁胡，陈丰场外\nC:WK1 LA1 LUp+j+t+z|韬骏一个全明杠，老罗一个暗杠，金钩钩杠上屁胡，陈丰场外\nC:LH4 GA1 WPGa SPGd+m1|老罗四朵花，阿鬼一个暗杠，韬骏点阿鬼小三元，升哥点阿鬼清龙小清，阿鬼一炮双响，陈丰场外\nC:SH4 SPLm|升哥四朵花，升哥点老罗小清，陈丰场外\nC:LUp+z|老罗屁胡，陈丰场外\nC:SK1 GK1 WUp+z|升哥一个全明杠，阿鬼一个全明杠，韬骏屁胡，陈丰场外\nC:GH4 GUp+z|阿鬼四朵花，阿鬼屁胡，陈丰场外\nG:WPCm|韬骏点陈丰小清，阿鬼场外\nW:SUp+z|升哥屁胡，韬骏场外\nS:WUp+z|韬骏再屁胡，升哥场外\nW:LK1 CK1 GPSm+j|老罗一个全明杠，陈丰一个全明杠，阿鬼点升哥金钩钩小清，韬骏场外\nG:SK1|升哥一个全明杠，流局，阿鬼场外\nL:GK1 CK2 SK1 WUp+z|阿鬼一个全明杠，陈丰两个全明杠，升哥一个全明杠，韬骏屁胡，老罗场外\nW:GUb+z|阿鬼碰碰胡自摸，韬骏场外\nG:SK1 LK1 WPCm|升哥一个全明杠，老罗一个全明杠，韬骏点陈丰小清，阿鬼场外\nW:LUm+z|老罗小清自摸，韬骏场外\nL:SUp+z|升哥屁胡，老罗场外\nS:CH4 WUm+z|陈丰四朵花，韬骏小清自摸，升哥场外\nW:CK1 SK1 SUm+z|陈丰一个全明杠，升哥一个全明杠，升哥小清自摸，韬骏场外\nS:WA1 WK2 CPWm+b1|韬骏一个暗杠，韬骏两个全明杠，陈丰点韬骏小清碰碰胡，升哥场外\nC:WH5 WK1 LK1 GUp+z|韬骏五朵花，韬骏一个全明杠，老罗一个全明杠，阿鬼屁胡，陈丰场外\nG:SK1 CUf+z|升哥一个全明杠，陈丰花龙屁胡，阿鬼场外\nC:LK1 SPGk|老罗一个全明杠，升哥点阿鬼七小对，陈丰场外\nS:LUp+z|老罗屁胡，升哥场外\nL:GH4 CPSq+e1|阿鬼四朵花，陈丰点升哥大清一色三节高，老罗场外\nC:GPSm+j|阿鬼点升哥小清金钩钩，陈丰场外\nG:SH4|升哥四朵花，流局，阿鬼场外\nG:SPWq|升哥点韬骏大清，阿鬼场外\nS:WUp+z CH4|韬骏屁胡，陈丰四朵花，升哥场外\nW:CH4 CK2 SK1|陈丰四朵花，陈丰两个全明杠，升哥一个全明杠，流局\nW:LPCk|老罗点陈丰七小对，韬骏场外\nL:GPCm|阿鬼点陈丰小清，老罗场外\nG:CK1 SH5 SK1|陈丰一个全明杠，升哥五朵花，升哥一个全明杠，流局，阿鬼场外\nG:CK1 SK1 LK1|陈丰一个全明杠，升哥一个全明杠，老罗一个全明杠，流局，阿鬼场外\nG:CH4 SK1 WPCk|陈丰四朵花，升哥一个全明杠，韬骏点陈丰七小对，阿鬼场外\nW:GPSm|阿鬼点升哥小清，韬骏场外"
  ],
  "80": [
    "LGWS",
    [
      [
        0,
        -18,
        8,
        9
      ],
      [
        18,
        0,
        17,
        19
      ],
      [
        -8,
        -17,
        0,
        12
      ],
      [
        -9,
        -19,
        -12,
        0
      ]
    ],
    "SH5 GPLm|升哥五朵花，阿鬼点老罗小清\nGK1 LA1|阿鬼一个全明杠，老罗一个暗杠，流局\nLPGd|老罗点阿鬼清龙\nSK1 WK1 GDW GPLm+b1|升哥一个全明杠，韬骏一个全明杠，阿鬼点韬骏一个明杠，阿鬼点老罗小清碰碰胡\nGK1 GH4 LK1 LPWq|阿鬼一个全明杠，阿鬼四朵花，老罗一个全明杠，老罗点韬骏大清\nGH4 WUp+z|阿鬼四朵花，韬骏屁胡\nGK1 LA1 GUp+z|阿鬼一个全明杠，老罗一个暗杠，阿鬼屁胡\nGK1|阿鬼一个全明杠，流局\nSK2 LPSk|升哥两个全明杠，老罗点升哥七小对\nWK1 WUp+z|韬骏一个全明杠，韬骏屁胡\nLK2 GK1|老罗两个全明杠，阿鬼一个全明杠，流局\nSK1 SA1 LPSk|升哥一个全明杠，升哥一个暗杠，老罗点升哥七小对\nGK1 SK1 SPLm|阿鬼一个全明杠，升哥一个全明杠，升哥点老罗小清\nSK1 WK2 GA1|升哥一个全明杠，韬骏两个全明杠，阿鬼一个暗杠，流局\nLA1 SK1 SUm+z|老罗一个暗杠，升哥一个全明杠，升哥小清自摸\nWH4 GPWs|韬骏四朵花，阿鬼点韬骏一色三步高\nGPLk|阿鬼点老罗七小对\nSK1 SH4 WK1 WPSm|升哥一个全明杠，升哥四朵花，韬骏一个全明杠，韬骏点升哥小清\nGUp+z|阿鬼屁胡\nGK1 LK1 SK1|阿鬼一个全明杠，老罗一个全明杠，升哥一个全明杠，流局\nWA1 WH4 GUb+z|韬骏一个暗杠，韬骏四朵花，阿鬼碰碰胡自摸\nWK1 GUm+b1+z|韬骏一个全明杠，阿鬼小清碰碰胡自摸\nWH4 WPSk|韬骏四朵花，韬骏点七小对\nLK1 GK1 GPWm|老罗一个全明杠，阿鬼一个全明杠，阿鬼点韬骏小清\nGK1 WK1 SK1|阿鬼一个全明杠，韬骏一个全明杠，升哥一个全明杠，流局\nWH4|韬骏四朵花，流局\nGH4 SPGk|阿鬼四朵花，升哥点阿鬼七小对\nGK1 WK1 SK1 LK1 GPSx+q1+b1|阿鬼一个全明杠，韬骏一个全明杠，升哥一个全明杠，老罗一个全明杠，阿鬼点升哥一色四节高大清碰碰胡\nWH4 LA1 GUp+z|韬骏四朵花，老罗一个暗杠，阿鬼屁胡\nWK1 LK1 LH4 LUd+y+z|韬骏一个全明杠，老罗一个全明杠，老罗四朵花，老罗清龙海底捞自摸\nGK1 LA1 SPLk|阿鬼一个全明杠，老罗一个暗杠，升哥点老罗七小对\nLK1 SA1|老罗一个全明杠，升哥一个暗杠，流局\nWA1 WK1 GK2 GPSm|韬骏一个暗杠，韬骏一个全明杠，阿鬼两个全明杠，阿鬼点升哥小清"
  ],
  "81": [
  "CGWS",
  [
    [
      0,
      -6,
      13,
      13
    ],
    [
      6,
      0,
      46,
      39
    ],
    [
      -13,
      -46,
      0,
      12
    ],
    [
      -13,
      -39,
      -12,
      0
    ]
  ],
  "SH4 WK1 GPWa+m1+b1|升哥四朵花 韬骏一个全明杠 阿鬼点韬骏小三元小清对对胡\nCH5 SUp+z|陈丰五朵花 升哥屁胡\nWPSd|韬骏点升哥清龙\nCH4 GUp+z|陈丰四朵花 阿鬼屁胡\nWPCd|韬骏点陈丰清龙\nSPCk|升哥点陈丰七小对\nGUp+z|阿鬼屁胡\nCH4 CPSq+d1|陈丰四朵花 陈丰点升哥大清清龙\nGPWd|阿鬼点韬骏清龙\nCDG SPCk|升哥又点陈丰七小对\nCPSd|陈丰点升哥清龙\nWH5 GK1 SA1 SK1 SPWm|韬骏五朵花 阿鬼一个全明杠 升哥一个暗杠 一个全明杠 升哥点韬骏小清\nCK1 WPGm|陈丰一个全明杠 韬骏点阿鬼小清\nWPSm|韬骏点升哥小清\nWK1 WDC GUk+z|韬骏一个全明杠 韬骏点陈丰一个杠 阿鬼七小对自摸\nSPCm|升哥点陈丰小清\nWK1 CUp+z|韬骏一个全明杠 陈丰屁胡\nCK1 GA1 CPGm+j|陈丰一个全明杠 阿鬼一个暗杠 陈丰点阿鬼小清金钩钩\nGUp+z|阿鬼又屁胡\nCUp+z|陈丰屁胡\nWPGm|韬骏点阿鬼小清\nCK1 WPGm|陈丰一个全明杠 韬骏又点阿鬼小清\nCUp+z|陈丰又屁胡\nCH4 WPSm+b1+j|陈丰四朵花 韬骏点升哥小清碰碰胡金钩钩\nGK1 CK1 CH4 SK1 WDC|阿鬼一个全明杠 陈丰一个全明杠 陈丰四朵花  升哥一个全明杠 韬骏点陈丰一个全明杠 流局\nCDG CPSm|陈丰点升哥小清\nCUp+z|陈丰又又屁胡\nCK1 CPWd|陈丰一个全明杠 流局\nCPGq|陈丰点阿鬼大清\nSDG GH4 CK1 GPSm+b1|阿鬼四朵花 陈丰一个全明杠 阿鬼点升哥小清对对胡\nGUp+h+z|阿鬼门前清屁胡\nSA1 GUd+z|升哥一个暗杠 阿鬼清龙自摸\nWK2 WH4 CK1 WUp+j+z|韬骏两个全明杠 韬骏四朵花 陈丰一个全明杠 韬骏金钩钩屁股\nCUsc+z|陈丰三色同顺屁股自摸\nCUp+h+z|陈丰门前清屁胡\nWK1 GK1 GUx+z|韬骏一个全明杠 阿鬼一个全明杠 阿鬼一色四节高自摸\nGUp+h+z|阿鬼又门前清屁胡"
],
 "82": ["LCGW",[[0,-8,6,8],[8,0,10,2],[-6,-10,0,-2],[-8,-2,2,0]],"LPGm|老罗点阿鬼小清\nLPWa4|老罗点韬骏一色四步高\nLK2 WPLm|老罗两个全明杠，韬骏点老罗小清\nCUp+z|陈丰屁胡\nWPCm|韬骏点陈丰小清\nWK1 CUp+z|韬骏一个全明杠，陈丰屁胡\nCK1 WK1 WH4 LPGd+h|陈丰一个全明杠，韬骏一个全明杠，韬骏四朵花，老罗点阿鬼门前清清龙\nGA1 WPCm|阿鬼一个暗杠，韬骏点陈丰小清\nLK1 GK1 GUp+t+z|老罗一个全明杠，阿鬼一个全明杠，阿鬼杠上屁胡\nCPLm|陈丰点老罗小清\nGK1 WPCm|阿鬼一个全明杠，韬骏点陈丰小清\nWPGq|韬骏点阿鬼大清\nLK2 GK1|老罗两个全明杠，阿鬼一个全明杠，流局\nLUp+z|老罗屁胡\nLK1 GH5 WK1 CK1|老罗一个全明杠，阿鬼五朵花，韬骏一个全明杠，陈丰一个全明杠，流局\nLUd+m1+z|老罗清龙小清自摸\nWA1 CK1 CPLm|韬骏一个暗杠，陈丰一个全明杠，陈丰点老罗小清\nGH4 CPWq|阿鬼四朵花，陈丰点韬骏大清\nWPGm|韬骏点阿鬼小清\nLK1 GPCq|老罗一个全明杠，阿鬼点陈丰大清\nGK1 WK1 LPWs|阿鬼一个全明杠，韬骏一个全明杠，老罗点韬骏一色三步高\nWK1|韬骏一个全明杠，流局\nLK1|老罗一个全明杠，流局\nWK1 GK1 CK1|韬骏一个全明杠，阿鬼一个全明杠，陈丰一个全明杠，流局\nWK1 GH5 CPGn|韬骏一个全明杠，阿鬼五朵花，陈丰点阿鬼混幺九\nCK1|陈丰一个全明杠，流局\nLPCd|流局\nGK1 LA1 LPGm|阿鬼一个全明杠，老罗一个暗杠，老罗点阿鬼小清\nGH4 WK1 GPWm|阿鬼四朵花，韬骏一个全明杠，阿鬼点韬骏小清\nCPGe3+m1|陈丰点阿鬼一色三同顺小清\nCUp+z|陈丰又屁胡\nWK2 GA1 CUp+z|韬骏两个全明杠，阿鬼一个暗杠，陈丰屁胡\nCUs+v+z|陈丰花上小清一色三步高自摸\nCK2 WUp+h+z|陈丰两个全明杠，韬骏门前清屁胡\nCA1 GK1 WK1|陈丰一个暗杠，阿鬼一个全明杠，韬骏一个全明杠，流局\nCK1 GUp+z|陈丰一个全明杠，阿鬼屁胡\nGK1 WUp+z|阿鬼一个全明杠，韬骏屁胡"]
};

const corrections={82:{27:"用户授权胡牌配平：原流局暂改老罗点陈丰清龙4番；非原始接龙，局次为暂定",33:"用户授权胡牌配平：原7番暂去小清副番1番，按一色三步高4番、花上胡1番、自摸1番结算；非原始接龙"},75:{13:"用户确认混一色自摸4番，不重复计屁胡",16:"用户确认韬骏场外",20:"用户确认阿鬼点炮"},76:{10:"用户确认花龙不另计屁胡",17:"用户指定补录碰碰胡副番1番，人工校准3分"},77:{8:"花龙不重复计屁胡",30:"末尾数字不计分",32:"用户确认老罗一个全明杠",38:"末尾数字不计分"},78:{19:"末尾数字不计分",23:"末尾数字不计分",27:"用户指定补录韬骏全明杠及单点阿鬼杠，共4分",28:"用户确认14番",30:"末尾数字不计分",31:"末尾数字不计分",34:"末尾数字不计分",35:"末尾数字不计分"},79:{1:"用户确认无副番",3:"用户确认老罗胡牌",26:"用户确认无额外副番",31:"用户确认韬骏场外"},80:{9:"用户确认无副番",12:"用户确认无副番",23:"用户确认升哥点炮",28:"用户确认14番"},81:{"8":"用户确认清一色清龙7番","10":"用户授权杠牌配平：暂归第10局，陈丰收陈毓圣单点杠1分；非原始接龙","25":"用户确认按单点杠1分","26":"用户授权杠牌配平：暂归第26局，陈丰收陈毓圣单点杠1分；非原始接龙","28":"用户授权胡牌配平：原流局暂改陈丰点吴韬骏清龙4番，原有全明杠保留；非原始接龙","30":"用户授权杠牌配平：暂归第30局，陈荣升收陈毓圣单点杠1分；非原始接龙","34":"用户确认三色同顺自摸3番，不重复计屁胡"}};
function parseEvent(token){
 const recipient=aliases[token[0]],kind=token[1];
 if(!recipient)throw Error("unknown recipient");
 if(kind==="K"||kind==="A"||kind==="H")return {kind:{K:"明杠",A:"暗杠",H:"花牌"}[kind],recipient,count:Number(token.slice(2))};
 if(kind==="D")return {kind:"单点杠",recipient,payer:aliases[token[2]]};
 if(kind==="U"||kind==="P"){
  const fans=token.slice(kind==="P"?3:2).split("+").map(code=>{if(!fanTable[code])throw Error("unknown fan "+code);const [name,fans]=fanTable[code];return {name,fans};});
  return {kind:"胡牌",recipient,method:kind==="U"?"self":"discard",...(kind==="P"?{payer:aliases[token[2]]}:{}),fans};
 }
 throw Error("unknown event "+token);
}
function archive(n,[roster,m,lines]){
 const matchId="MOAP"+String(n).padStart(4,"0"),ids=[...roster].map(k=>aliases[k]),events=[],hands=[];
 for(const [i,line] of lines.split("\n").entries()){
  const [encoded,raw]=line.split("|");if(!raw)throw Error("missing raw "+matchId+" "+i);
  const [prefix,body]=encoded.includes(":")?encoded.split(":"):[null,encoded];
  const number=i+1,sitOutId=prefix?aliases[prefix]:null;
  const es=body.split(" ").map(parseEvent);
  if(n===76&&number===17)es.find(e=>e.kind==="胡牌").audit="用户指定补录碰碰胡副番";
  if(n===78&&number===27)for(const e of es.filter(e=>e.kind!=="胡牌"))e.audit="用户指定补录，非原始接龙";
  if(n===81&&[10,26,30].includes(number))es[0].audit=corrections[n][number];
  if(n===81&&number===28)es.find(e=>e.kind==="胡牌").audit=corrections[n][number];
  if(n===82&&[27,33].includes(number))es.find(e=>e.kind==="胡牌").audit=corrections[n][number];
  const wins=es.filter(e=>e.kind==="胡牌");
  const w=wins[0];
  hands.push({number,raw,sitOutId,outcome:w?"win":"draw",winnerId:w?.recipient??null,method:w?.method??null,discarderId:w?.payer??null,pattern:w?.fans.map(f=>f.name).join("、")??"",wins:wins.map(e=>({winnerId:e.recipient,method:e.method,discarderId:e.payer??null})),...(corrections[n]?.[number]?{confirmedCorrection:corrections[n][number]}:{})});
  events.push(es);
 }
 return {matchId,date:n===81?"2026-12-11":null,source:n===82?"用户提供37局原始接龙与正式净对位截图；用户授权第27、33局胡牌配平，保留原文，非实际漏记事件的证明":n===81?"用户提供37局原始接龙及2026-12-14正式净对位截图；用户授权杠牌及流局配平，暂定局次，保留原始接龙与已有胡牌番种":"用户原始接龙与正式对位截图；已确认更正及补录另存审计依据",rulesVersion:"老铁门国标麻将番种特供版",pointsPerFan:1,officialScores:Object.fromEntries(ids.map((id,i)=>[id,m[i].reduce((a,b)=>a+b,0)])),officialDirections:ids.flatMap((from,i)=>ids.flatMap((to,j)=>i===j?[]:[{fromPlayerId:from,toPlayerId:to,points:m[i][j]}])),hands,events,calibrations:[],...(n===81?{priorConfirmedScores:{P002:14,P003:94,P004:-43,P005:-65},priorConfirmedDirections:[{"fromPlayerId":"P002","toPlayerId":"P003","points":-8},{"fromPlayerId":"P002","toPlayerId":"P004","points":9},{"fromPlayerId":"P002","toPlayerId":"P005","points":13},{"fromPlayerId":"P003","toPlayerId":"P002","points":8},{"fromPlayerId":"P003","toPlayerId":"P004","points":46},{"fromPlayerId":"P003","toPlayerId":"P005","points":40},{"fromPlayerId":"P004","toPlayerId":"P002","points":-9},{"fromPlayerId":"P004","toPlayerId":"P003","points":-46},{"fromPlayerId":"P004","toPlayerId":"P005","points":12},{"fromPlayerId":"P005","toPlayerId":"P002","points":-13},{"fromPlayerId":"P005","toPlayerId":"P003","points":-40},{"fromPlayerId":"P005","toPlayerId":"P004","points":-12}]}:{})};
}
export const lateArchives=Object.freeze(Object.fromEntries(Object.entries(source).map(([n,block])=>{const a=archive(Number(n),block);return [a.matchId,a];})));
