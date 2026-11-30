export const CORE_HONOR_IDS = new Set(["H001", "H002", "H003"]);
export const OFFICIAL_HONOR_IDS = new Set(["H001", "H002", "H003", "H004"]);
export const HONOR_CATALOG = [
  {
    honorId:"H001", name:"MOAP赛季总冠军",
    unit:"分", allowTie:false,
    rule:"单赛季累计总积分最高的牌手获得MOAP赛季总冠军。若累计总积分完全相同，则依次比较场均积分、MVP场次积分、正分场次积分及爆发场次积分；前一项分出高低后立即停止比较。若全部比较条件仍完全相同，则该赛季MOAP赛季总冠军暂不颁发。"
  },
  {
    honorId:"H002", name:"MOAP巅峰赛冠军",
    unit:"分", allowTie:true,
    rule:"每赛季巅峰赛全场最终积分最高的牌手获得MOAP巅峰赛冠军。该荣誉仅依据该赛季巅峰赛最终全场成绩评选，不累计常规牌局成绩。若最高积分并列，则并列获得MOAP巅峰赛冠军。"
  },
  {
    honorId:"H003", name:"MOAP年度最有价值牌手",
    unit:"星", allowTie:false,
    rule:"单赛季累计MVP星数最高的牌手获得MOAP年度最有价值牌手。每次MVP根据该场最终积分获得1～5星：低于50分为1星，50～64分为2星，65～79分为3星，80～99分为4星，100分及以上为5星。若累计星数相同，则依次比较五星MVP次数、四星及以上MVP次数、三星及以上MVP次数、MVP总次数、MVP场次累计积分及MVP率；全部条件仍完全相同则暂不颁发。"
  },
  {
    honorId:"H004", name:"MOAP月最佳牌手",
    unit:"星/场", allowTie:false,
    rule:"每个自然月独立评选，所有正式比赛均纳入统计，包括四人局、五人局及巅峰赛。牌手当月有效参赛场次达到3场及以上方具备资格；实际参赛且存在有效最终积分的场次计入，缺席和null积分不计入，零分计入。MVP星效＝当月MVP累计星数÷当月有效参赛场次，MVP星级完全沿用H003现行规则。MVP星效相同时，依次比较当月MVP累计星数、五星MVP次数、四星及以上MVP次数、三星及以上MVP次数、MVP总次数、MVP场次累计积分、当月场均积分、当月非负分率及当月最高单场积分。全部条件仍完全相同，则当月荣誉不予颁发。当月未结束时只显示实时暂列，不授予正式荣誉；自然月结束后按已同步的正式比赛成绩结算。"
  }
];

export const HONOR_DETAILS = {};
