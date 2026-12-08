import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {HAND_ARCHIVES,HAND_PLAYER_ALIASES} from "../match-hand-archive.js";
import {getHandArchive,summarizeHands,verifyHandArchive,matchHandArchiveHtml} from "../match-hands.js";
const archive=HAND_ARCHIVES.MOAP0066;
const match={matchId:archive.matchId,date:archive.date,matchType:"五人局",season:"S3",round:19,results:Object.entries(archive.officialScores).map(([playerId,score])=>({playerId,score,isAbsent:false,isMvp:playerId==="P001"}))};
const rows=archive.officialDirections.map(row=>({...row,matchId:match.matchId}));
test("all thirty source hands retain sequence, distinct sit-out, and original events",()=>{
 assert.deepEqual(archive.hands.map(h=>h.number),Array.from({length:30},(_,i)=>i+1));
 assert.equal(archive.pointsPerFan,1);
 for(const h of archive.hands){
  assert.ok(h.raw.length>0);
  assert.ok(Object.hasOwn(archive.officialScores,h.sitOutId));
  if(h.outcome==="win"){assert.ok(Object.hasOwn(archive.officialScores,h.winnerId));assert.notEqual(h.winnerId,h.sitOutId);}
  if(h.method==="discard"){assert.ok(Object.hasOwn(archive.officialScores,h.discarderId));assert.notEqual(h.discarderId,h.winnerId);assert.notEqual(h.discarderId,h.sitOutId);}
 }
 assert.deepEqual(archive.hands[13],{number:14,raw:"阿鬼明杠，升哥点韬骏大清，老罗场外；阿鬼+3，升哥+6",confirmedMelds:[{playerId:"P003",type:"明杠",sourcePoints:3}],sitOutId:"P001",outcome:"win",winnerId:"P005",method:"discard",discarderId:"P004",pattern:"清一色"});
 assert.deepEqual(HAND_PLAYER_ALIASES,{"阿鬼":"P003","老罗":"P001","升哥":"P005"});
 assert.equal(archive.hands[3].pattern,"混一色");
 assert.equal(archive.hands[3].winnerId,"P003");
 assert.equal(archive.hands[3].discarderId,"P001");
 assert.deepEqual(archive.hands.filter(h=>h.method==="discard").map(h=>[h.number,h.winnerId,h.discarderId]),[[4,"P003","P001"],[8,"P004","P005"],[9,"P005","P003"],[13,"P001","P005"],[14,"P005","P004"],[20,"P005","P004"],[21,"P002","P003"],[23,"P001","P002"],[26,"P001","P002"]]);
 assert.equal(archive.hands[12].pattern,"一色四步高、清一色");
 assert.equal(archive.hands[21].pattern,"混一色、碰碰胡");
 assert.ok(archive.hands.every(h=>!/大清|小清/.test(h.pattern)));
 assert.match(archive.hands[3].raw,/小清/);
 assert.match(archive.hands[12].raw,/老罗点升哥一色四步高大清/);
 assert.match(archive.hands[25].raw,/老罗\+11/);
 assert.match(archive.hands[29].raw,/两个暗杠/);
});
test("summary counts all confirmed fart-hand wins as self draws and hand 14 as discard win",()=>{
 const {counts,players}=summarizeHands(archive);
 assert.deepEqual(counts,{total:30,draw:5,win:25,pending:0,self:16,discard:9});
 assert.equal(players.reduce((s,p)=>s+p.hands,0),120);
 assert.equal(players.reduce((s,p)=>s+p.sitOut,0),30);
 assert.equal(players.reduce((s,p)=>s+p.wins,0),25);
 assert.equal(players.reduce((s,p)=>s+p.self,0),16);
 assert.equal(archive.hands.filter(h=>h.pattern.includes("屁胡")).length,9);
 assert.ok(archive.hands.filter(h=>h.pattern.includes("屁胡")).every(h=>h.method==="self"));
 assert.equal(players.reduce((s,p)=>s+p.discards,0),9);
 assert.ok(players.every(p=>p.hands+p.sitOut===30));
});
test("official match and independent screenshot cells match without claiming reconstructed settlement",()=>{
 assert.equal(getHandArchive(match),archive);
 assert.equal(getHandArchive({...match,matchId:"MOAP0065"}),null);
 assert.equal(getHandArchive({...match,results:[]}),archive);
 assert.equal(getHandArchive({...match,matchId:"MOAP0067",results:[]}),null);
 assert.equal(getHandArchive({...match,status:"draft"}),archive);
 assert.equal(getHandArchive({...match,date:"2026-08-21"}),archive);
 assert.deepEqual(Object.values(archive.officialScores),[36,-25,1,-13,1]);
 assert.equal(rows.length,20);
 assert.equal(rows.find(r=>r.fromPlayerId==="P004"&&r.toPlayerId==="P001").points,2);
 assert.equal(rows.find(r=>r.fromPlayerId==="P001"&&r.toPlayerId==="P004").points,1);
 const before=JSON.stringify({match,rows,archive});
 assert.deepEqual(verifyHandArchive(match,rows),{scoreMatches:true,matchedCells:20,totalCells:20,complete:true,settlementVerified:false});
 assert.equal(verifyHandArchive(match,rows.slice(1)).complete,false);
 const mismatched={...match,results:match.results.map((r,i)=>i===0?{...r,score:37}:r)};
 assert.equal(getHandArchive(mismatched),archive);
 assert.equal(verifyHandArchive(mismatched,rows,archive).scoreMatches,false);
 assert.equal(JSON.stringify({match,rows,archive}),before);
});
test("mobile hand archive shows only match overview, player performance and all thirty cards",()=>{
 const html=matchHandArchiveHtml(match,rows);
 assert.match(html,/逐手胡牌记录/);
 assert.match(html,/本场概况/);
 assert.match(html,/本场牌手表现/);
 assert.match(html,/30手完整记录/);
 assert.match(html,/胡牌率、点炮率按参与手数计算；自摸率、点炮胡率按胡牌次数计算/);
 assert.ok(!html.includes("原表分值标注"));
 assert.ok(!html.includes("hand-log-source"));
 assert.match(html,/逐手积分尚未通过正式核验/);
 assert.equal((html.match(/data-hand-number=/g)||[]).length,30);
 assert.equal((html.match(/class="hand-player-card"/g)||[]).length,5);
 const performance=html.split('<h4>本场牌手表现</h4>')[1].split('<h4>30手完整记录</h4>')[0];
 const cards=[...performance.matchAll(/<article class="hand-player-card">([\\s\\S]*?)<\\/article>/g)].map(([,card])=>card);
 assert.equal(cards.length,5);
 for(const card of cards){
  const metricKeys=[...card.matchAll(/<div class="hand-player-metric" data-metric="([^"]+)">/g)].map(([,key])=>key);
  assert.deepEqual(metricKeys,["wins","self","discardWins","discards"]);
  assert.ok(!card.includes("hand-player-sub"));
 }
 assert.match(cards[0],/data-metric="discardWins"><span>点炮胡<\\/span><b>3<small> 次<\\/small><\\/b><em>50\\.0%<\\/em>/);
 assert.match(cards[0],/data-metric="discards"><span>点炮<\\/span><b>1<small> 次<\\/small><\\/b><em>4\\.3%<\\/em>/);
 assert.ok(!html.includes("<table"));
 for(const removed of ["逐手累计吃分矩阵","逐手净对位矩阵","历史方向格","30手积分流水","已确认规则与待核对事项","逐手积分独立复算"])assert.ok(!html.includes(removed));
 assert.equal(matchHandArchiveHtml({...match,matchId:"MOAP0065"},rows),"");
 assert.match(matchHandArchiveHtml({...match,date:"2026-08-21",results:[]},[]),/比赛日期与原档案待核对/);
 assert.match(matchHandArchiveHtml({...match,date:"2026-08-21",results:[]},[]),/30手完整记录/);
 assert.match(html,/id="matchHandArchiveSection"/);
 const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
 const build=readFileSync(new URL("../build.mjs",import.meta.url),"utf8");
 assert.match(app,/\$\{header\}\$\{overview\}\$\{matchHandArchiveHtml\(match,/);
 assert.match(app,/data-hand-archive-jump/);
 assert.match(app,/getHandArchive\(m\)/);
 assert.match(app,/view==="full"\?matchHandArchiveHtml\(match,/);
 assert.match(build,/'match-hand-archive\.js'/);
 assert.match(build,/'match-hands\.js'/);
});

test("hand 3 retains original source and records user-confirmed fart hand",()=>{assert.equal(archive.hands[2].pattern,"门前清、屁胡");assert.equal(archive.hands[2].raw,"升哥门前清自摸，陈丰场外；升哥+9");});
