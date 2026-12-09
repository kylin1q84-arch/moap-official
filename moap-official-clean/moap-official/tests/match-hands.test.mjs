import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {HAND_ARCHIVES,HAND_PLAYER_ALIASES} from "../match-hand-archive.js";
import {getHandArchive,summarizeHands,verifyHandArchive,matchHandArchiveHtml} from "../match-hands.js";
import {approvedMatch66} from "../approved-match66.js";
const archive=HAND_ARCHIVES.MOAP0066;
const match={matchId:archive.matchId,date:archive.date,matchType:"五人局",season:"S3",round:19,results:Object.entries(archive.officialScores).map(([playerId,score])=>({playerId,score,isAbsent:false,isMvp:playerId==="P001"}))};
const rows=archive.officialDirections.map(row=>({...row,matchId:match.matchId}));
const approved=approvedMatch66();
const approvedMatch={...match,approvedHandSettlement:true,results:Object.entries(approved.scores).map(([playerId,score])=>({playerId,score,isAbsent:false,isMvp:playerId==="P001"}))};
const approvedRows=approved.netDirections.map(row=>({...row,matchId:match.matchId}));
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
 assert.equal(getHandArchive({...match,matchId:"MOAP0067",results:[]}).hands.length,37);
 assert.equal(getHandArchive({...match,matchId:"MOAP0068",results:[]}).hands.length,33);
 assert.equal(getHandArchive({...match,matchId:"MOAP0069",results:[]}).hands.length,31);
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
 assert.match(html,/逐局胡牌记录/);
 assert.match(html,/本场概况/);
 assert.match(html,/本场牌手表现/);
 assert.match(html,/30局完整记录/);
 assert.match(html,/点炮率按点炮局数除以参与局数；一炮双响计1局、赔付2人次/);
 assert.ok(!html.includes("原表分值标注"));
 assert.ok(!html.includes("hand-log-source"));
 assert.match(html,/逐局积分尚未通过正式核验/);
 assert.equal((html.match(/data-hand-number=/g)||[]).length,30);
 assert.equal((html.match(/class="hand-player-card"/g)||[]).length,5);
 const performance=html.split('<h4>本场牌手表现</h4>')[1].split('<h4>30局完整记录</h4>')[0];
 const cards=[...performance.matchAll(/<article class="hand-player-card">([\s\S]*?)<\/article>/g)].map(([,card])=>card);
 assert.equal(cards.length,5);
 for(const card of cards){
  const metricKeys=[...card.matchAll(/<div class="hand-player-metric" data-metric="([^"]+)">/g)].map(([,key])=>key);
  assert.deepEqual(metricKeys,["wins","self","discardWins","discards"]);
  assert.ok(!card.includes("hand-player-sub"));
 }
 assert.match(cards[0],/data-metric="discardWins"><span>点炮胡<\/span><b>3<small> 次<\/small><\/b><em>50\.0%<\/em>/);
 assert.match(cards[0],/data-metric="discards"><span>点炮<\/span><b>1<small> 局<\/small><\/b><em>4\.3%<\/em>/);
 assert.ok(!html.includes("<table"));
 for(const removed of ["逐局累计吃分矩阵","逐局净对位矩阵","历史方向格","30局积分流水","已确认规则与待核对事项","逐局积分独立复算"])assert.ok(!html.includes(removed));
 assert.equal(matchHandArchiveHtml({...match,matchId:"MOAP0065"},rows),"");
 assert.match(matchHandArchiveHtml({...match,date:"2026-08-21",results:[]},[]),/比赛日期与原档案待核对/);
 assert.match(matchHandArchiveHtml({...match,date:"2026-08-21",results:[]},[]),/30局完整记录/);
 assert.match(html,/id="matchHandArchiveSection"/);
 const approvedHtml=matchHandArchiveHtml(approvedMatch,approvedRows);
 assert.equal((approvedHtml.match(/class="hand-log-card has-settlement"/g)||[]).length,30);
 assert.equal((approvedHtml.match(/class="hand-log-section hand-log-breakdown"/g)||[]).length,30);
 assert.equal((approvedHtml.match(/class="hand-log-section hand-log-result"/g)||[]).length,30);
 const secondHand=approvedHtml.match(/<article class="hand-log-card has-settlement" data-hand-number="2">([\s\S]*?)<\/article>/)?.[1]||"";
 assert.ok(secondHand);
 const summaryAt=secondHand.indexOf('class="hand-log-summary"');
 const breakdownAt=secondHand.indexOf('class="hand-log-section hand-log-breakdown"');
 const resultAt=secondHand.indexOf('class="hand-log-section hand-log-result"');
 assert.ok(summaryAt>=0&&summaryAt<breakdownAt&&breakdownAt<resultAt);
 assert.match(secondHand,/番种与结算/);
 assert.match(secondHand,/本局净积分/);
 assert.match(secondHand,/各付/);
 const styles=readFileSync(new URL("../style.css",import.meta.url),"utf8");
 assert.match(styles,/#matchModalBackdrop \.hand-log-list\{[\s\S]*?grid-template-columns:minmax\(0,1fr\)/);
 assert.match(styles,/grid-template-columns:minmax\(155px,\.72fr\) minmax\(0,1\.55fr\) minmax\(0,1\.7fr\)/);
 assert.match(styles,/@media\(max-width:1050px\) and \(min-width:761px\)/);
 assert.match(styles,/@media\(max-width:760px\)/);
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

test("match-detail summaries use the same discard-hand denominator as analysis",()=>{
 let hands=0,payouts=0,wins=0,winHands=0;
 for(const a of Object.values(HAND_ARCHIVES)){
  const s=summarizeHands(a);
  hands+=s.players.reduce((n,p)=>n+p.discardHands,0);payouts+=s.players.reduce((n,p)=>n+p.discards,0);
  wins+=s.counts.self+s.counts.discard;winHands+=s.counts.win;
  assert.ok(s.players.every(p=>p.discardHands<=p.discards));
 }
 assert.deepEqual([hands,payouts,wins,winHands],[192,195,470,467]);
 const a=HAND_ARCHIVES.MOAP0079,s=summarizeHands(a),g=s.players.find(p=>p.playerId==="P003");
 assert.equal(g.discards-g.discardHands,1);
 const html=matchHandArchiveHtml({matchId:a.matchId,results:[]},[]);
 assert.match(html,/赔付 \d+ 人次/);
});
