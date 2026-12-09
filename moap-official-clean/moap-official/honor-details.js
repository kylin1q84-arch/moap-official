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
    rule:"每个自然月独立评选，纳入四人场、五人轮换场与巅峰赛的正式成绩。当月正式牌局少于3场时不进行评选；达到门槛后，牌手当月有效参赛至少3场才具备资格，零分计入，缺席及空积分不计入。MVP星效＝当月MVP累计星数÷有效参赛场次，星级沿用H003规则。星效相同时，依次比较MVP累计星数、MVP总次数、MVP场次累计积分及当月场均积分，均以较高者优先；前一项分出高低后立即停止比较。五项指标完全相同则不颁发，不设置并列获奖。自然月按北京时间划分，月内排名为暂列。月末之后须复核云端正式成绩并确认归档，才记为正式荣誉。"
  }
];

export const HONOR_DETAILS = {};
