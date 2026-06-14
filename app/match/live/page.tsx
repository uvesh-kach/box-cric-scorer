"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleDot, RotateCcw, Settings2, UserCheck } from "lucide-react";
import { BallEvent, Player, WicketType } from "@/lib/types";
import { useMatchStore } from "@/store/matchStore";
import { BALLS_PER_OVER, getTotalRunsForBall, isLegalDelivery, wicketCountsForBowler } from "@/lib/match-engine";
import { calculateSeriesStanding, getSeriesLeadText } from "@/lib/series";
import { loadCompletedMatches } from "@/lib/storage";

export default function LiveMatch() {
   const router = useRouter();
   const {
      match,
      history,
      hydrated,
      hydrateMatch,
      addBall,
      undoLastBall,
      selectNextBatter,
      reselectBatter,
      reselectBatterSnapshot,
      selectNextBowler,
      reselectBowler,
      reselectBowlerSnapshot,
      undoWicket,
      undoWicketSnapshot,
      swapStrike,
      startNextInnings,
      changeLiveOvers,
      reselectOpeners,
      closeCurrentInnings,
   } = useMatchStore();
   const [nextInningsStrikerId, setNextInningsStrikerId] = useState("");
   const [nextInningsNonStrikerId, setNextInningsNonStrikerId] = useState("");
   const [nextInningsBowlerId, setNextInningsBowlerId] = useState("");
   const [showWicketDialog, setShowWicketDialog] = useState(false);
   const [selectedWicketType, setSelectedWicketType] = useState<WicketType>("bowled");
   const [dismissedBatterId, setDismissedBatterId] = useState("");
   const [fielderId, setFielderId] = useState("");
   const [showAllOversDialog, setShowAllOversDialog] = useState(false);
   const [showReselectOpenersDialog, setShowReselectOpenersDialog] = useState(false);
   const [showNextInningsSetupDialog, setShowNextInningsSetupDialog] = useState(false);
   const [showChangeConfigDialog, setShowChangeConfigDialog] = useState(false);
   const [configOvers, setConfigOvers] = useState("");
   const [configWideExtra, setConfigWideExtra] = useState(false);
   const [configNoBallExtra, setConfigNoBallExtra] = useState(false);

   useEffect(() => {
      hydrateMatch();
   }, [hydrateMatch]);

   useEffect(() => {
      if (hydrated && match && match.currentInnings === 2 && match.status === "completed") {
         router.push("/match/summary");
      }
   }, [hydrated, match, router]);

   if (!hydrated) {
      return <div className="p-3">Loading match...</div>;
   }

   if (!match) {
      return <div className="p-3">No active match</div>;
   }

   const inningsComplete = match.status === "completed";
   const inningsBreak = match.status === "innings_break";
   const inningsClosed = inningsComplete || inningsBreak;
   const waitingForNextBatter = Boolean(match.pendingBatterSlot);
   const waitingForNextBowler = match.pendingBowlerChange;
   const scoreText = `${match.score}/${match.wickets}`;
   const overText = `${match.overs}.${match.balls} / ${match.oversPerInnings}`;
   const seriesLeadText = getSeriesLeadText(calculateSeriesStanding(match, loadCompletedMatches()));
   const displayedOverNumber = inningsClosed && match.balls === 0 && match.overs > 0 ? match.overs : match.overs + 1;
   const overEvents = getEventsForOver(match.events, displayedOverNumber);
   const overBallSlots = getOverBallSlots(overEvents);

   const battingRows = match.battingOrder?.length > 0 ? match.battingOrder : [match.striker, match.nonStriker];

   const batterStats = getCurrentBatterStats(battingRows, match.events, match.striker.id, match.nonStriker.id);

   const bowlerStats = getCurrentBowlerStats(match.events, match.bowler.id, match.wideExtra, match.noBallExtra);
   const nextBatters = getAvailableNextBatters(match);
   const bowlingTeamPlayers = getBowlingTeamPlayers(match);
   const bowlerOptions = bowlingTeamPlayers.map((player) => ({
      player,
      stats: getCurrentBowlerStats(match.events, player.id, match.wideExtra, match.noBallExtra),
   }));
   const canScoreBall = !inningsComplete && !inningsBreak && !waitingForNextBatter && !waitingForNextBowler;
   const chaseInfo = getChaseInfo(match);
   const nextInningsBattingTeam = inningsBreak ? (match.battingTeam === "A" ? "B" : "A") : match.battingTeam;
   const nextInningsBatters = nextInningsBattingTeam === "A" ? match.playersA : match.playersB;
   const nextInningsBowlers = nextInningsBattingTeam === "A" ? match.playersB : match.playersA;
   const canStartNextInnings =
      nextInningsStrikerId && nextInningsNonStrikerId && nextInningsBowlerId && nextInningsStrikerId !== nextInningsNonStrikerId;
   const canUndoBall = history.length > 0;
   const canReselectBatter = Boolean(reselectBatterSnapshot) && !waitingForNextBatter;
   const canReselectBowler = Boolean(reselectBowlerSnapshot) && !waitingForNextBowler && !waitingForNextBatter;
   // The snapshot is cleared on the next scored ball, so its presence means the wicket is still safe to revert.
   const canUndoWicket = Boolean(undoWicketSnapshot) && (!waitingForNextBatter || inningsBreak);
   const currentBattingTeamSymbol = resolveBattingTeam(match);
   const currentBattingPlayers = currentBattingTeamSymbol === "A" ? match.playersA : match.playersB;
   const isAllOut = match.wickets >= currentBattingPlayers.length - 1;
   const canChangeLiveConfig =
      match.currentInnings === 1 &&
      (match.status === "live" || match.status === "innings_break") &&
      !isAllOut;
   const configOversNumber = Number(configOvers);
   const minimumConfigOvers = match.status === "live" ? match.overs + 1 : match.oversPerInnings + 1;
   const configOversIsValid = Number.isInteger(configOversNumber) && configOversNumber >= minimumConfigOvers;
   const configOversError =
      showChangeConfigDialog && !configOversIsValid
         ? match.status === "live"
            ? `Overs must be at least ${minimumConfigOvers}.`
            : `Overs must be greater than ${match.oversPerInnings}.`
         : "";
   const canSaveConfig = canChangeLiveConfig && configOversIsValid;

   const canReselectOpeners = match.currentInnings === 2 && match.status === "live" && match.events.length === 0;

   const previousOverNumber = displayedOverNumber - 1;
   const allMatchPlayers = [...match.playersA, ...match.playersB];

   const battingTeamSymbol =
      match.status === "innings_break" ? (match.battingTeam === "A" ? "B" : "A") : resolveBattingTeam(match);
   const battingTeamName = getTeamLabel(match, battingTeamSymbol);
   const opposingTeamName = getTeamLabel(match, battingTeamSymbol === "A" ? "B" : "A");

   const allPreviousOversData = Array.from({ length: previousOverNumber }, (_, i) => i + 1)
      .reverse()
      .map((overNum) => {
         const evts = getEventsForOver(match.events, overNum);
         const bowlerName =
            evts.length > 0 && evts[0].bowledById ? allMatchPlayers.find((p) => p.id === evts[0].bowledById)?.name : "";

         let overRuns = 0;
         let overWickets = 0;
         let legalBalls = 0;
         for (const e of evts) {
            overRuns += getTotalRunsForBall(e, { wideExtra: match.wideExtra, noBallExtra: match.noBallExtra });
            if (e.isWicket) overWickets++;
            if (isLegalDelivery(e)) legalBalls++;
         }

         return {
            overNum,
            bowlerName,
            events: evts,
            runs: overRuns,
            wickets: overWickets,
            legalBalls,
         };
      });

   const addRun = (runs: number) => {
      addBall({ runs });
   };

   const addWide = () => {
      addBall({ runs: 0, extraType: "wide" });
   };

   const addNoBall = () => {
      addBall({ runs: 0, extraType: "no-ball" });
   };

   const openWicketDialog = () => {
      setSelectedWicketType("bowled");
      setDismissedBatterId(match.striker.id);
      setFielderId("");
      setShowWicketDialog(true);
   };

   const closeWicketDialog = () => {
      setShowWicketDialog(false);
      setSelectedWicketType("bowled");
      setDismissedBatterId("");
      setFielderId("");
   };

   const handleWicketTypeChange = (wicketType: WicketType) => {
      setSelectedWicketType(wicketType);

      if (!wicketAllowsDismissedBatterSelection(wicketType)) {
         setDismissedBatterId(match.striker.id);
      }

      if (!wicketNeedsFielder(wicketType)) {
         setFielderId("");
      }
   };

   const confirmWicket = () => {
      if (wicketNeedsFielder(selectedWicketType) && !fielderId) {
         return;
      }

      const finalDismissedPlayerId = wicketAllowsDismissedBatterSelection(selectedWicketType)
         ? dismissedBatterId || match.striker.id
         : match.striker.id;

      addBall({
         runs: 0,
         isWicket: true,
         wicketType: selectedWicketType,
         dismissedPlayerId: finalDismissedPlayerId,
         fielderId: wicketNeedsFielder(selectedWicketType) ? fielderId : undefined,
      });

      closeWicketDialog();
   };

   const handleConfirmInningsSetup = () => {
      const striker = nextInningsBatters.find((player) => player.id === nextInningsStrikerId);
      const nonStriker = nextInningsBatters.find((player) => player.id === nextInningsNonStrikerId);
      const bowler = nextInningsBowlers.find((player) => player.id === nextInningsBowlerId);

      if (!striker || !nonStriker || !bowler) {
         return;
      }

      if (inningsBreak) {
         startNextInnings({ striker, nonStriker, bowler });
      } else if (showReselectOpenersDialog) {
         reselectOpeners({ striker, nonStriker, bowler });
      }

      setNextInningsStrikerId("");
      setNextInningsNonStrikerId("");
      setNextInningsBowlerId("");
      setShowReselectOpenersDialog(false);
      setShowNextInningsSetupDialog(false);
   };

   const openChangeConfigDialog = () => {
      setConfigOvers(String(match.status === "live" ? match.oversPerInnings : match.oversPerInnings + 1));
      setConfigWideExtra(match.wideExtra);
      setConfigNoBallExtra(match.noBallExtra);
      setShowChangeConfigDialog(true);
   };

   const handleSaveConfig = () => {
      if (!canSaveConfig) {
         return;
      }

      changeLiveOvers(configOversNumber);
      setShowChangeConfigDialog(false);
   };

   const completedOversForCrr = match.overs + match.balls / 6;
   const crr = completedOversForCrr > 0 ? (match.score / completedOversForCrr).toFixed(2) : "0.00";

   let rrr: string | null = null;
   if (match.currentInnings === 2 && match.target !== null) {
      const remainingRuns = Math.max(match.target - match.score, 0);
      const remainingBalls = Math.max(match.oversPerInnings * 6 - (match.overs * 6 + match.balls), 0);
      const remainingOvers = remainingBalls / 6;
      if (remainingOvers > 0) {
         rrr = (remainingRuns / remainingOvers).toFixed(2);
      } else {
         rrr = remainingRuns > 0 ? "∞" : "0.00";
      }
   }

   return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fde68a,transparent_26%),linear-gradient(180deg,#fff7ed_0%,#ffffff_45%,#f8fafc_100%)] px-2 py-3 pb-24">
         <div className="mx-auto max-w-3xl space-y-3">
            <div className="rounded-3xl border border-amber-200 bg-white/90 p-4 shadow-sm backdrop-blur">
               <div className="flex items-start justify-between gap-3">
                  <div>
                     <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                           <span className="text-base sm:text-lg font-bold text-slate-900">{battingTeamName}</span>
                           <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">vs</span>
                           <span className="text-sm sm:text-base text-slate-400 font-medium">{opposingTeamName}</span>
                        </div>
                     </div>
                     <div className="mt-2 text-4xl font-bold tracking-tight">{scoreText}</div>
                     {seriesLeadText && <div className="mt-2 text-xs font-medium text-amber-700">{seriesLeadText}</div>}
                  </div>
                  <div className="text-center">
                     <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-2 text-right">
                        <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Overs</div>
                        <div className="text-sm font-semibold text-slate-900">{overText}</div>
                     </div>
                     <div className="mt-2 inline-flex items-center gap-2 text-xs animate-pulse uppercase tracking-[0.18em] text-emerald-600">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 "></span>
                        Live
                     </div>
                  </div>
               </div>

               {!inningsClosed && (
                  <div className="mt-2 flex gap-4 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                     <div>
                        CRR: <span className="text-slate-900">{crr}</span>
                     </div>
                     {rrr !== null && (
                        <div>
                           RRR: <span className="text-slate-900">{rrr}</span>
                        </div>
                     )}
                  </div>
               )}

               {(inningsComplete || inningsBreak) && (
                  <div className="mt-2 text-xs text-slate-500">
                     {inningsComplete
                        ? match.currentInnings === 2 && chaseInfo
                           ? chaseInfo.resultText
                           : "Innings complete"
                        : `Innings break. Target: ${match.target}`}
                  </div>
               )}
               {chaseInfo && (
                  <div className="mt-1 text-xs text-slate-500">
                     {inningsComplete ? chaseInfo.resultText : chaseInfo.summaryText}
                  </div>
               )}
            </div>

            <div className="rounded-3xl border bg-white/90 p-3 text-xs shadow-sm backdrop-blur">
               <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                     {battingRows.map((player) => {
                        const isStriker = player.id === match.striker.id;
                        const stats = batterStats[player.id] ?? { runs: 0, balls: 0 };

                        return (
                           <div
                              key={player.id}
                              className={`flex relative items-baseline justify-between ${isStriker ? "font-bold" : "font-medium"}`}
                              style={{ width: "8rem" }}
                           >
                              <span className="truncate mr-2">
                                 {player.name}
                        
                              </span>
                              <span className="shrink-0 ">
                                 {stats.runs} ({stats.balls})
                              </span>
                              <span className="absolute" style={{right: "-8px"}}>{isStriker ? " *" : ""}</span>
                              
                           </div>
                        );
                     })}
                  </div>

                  <div className="ml-auto flex shrink-0 flex-col justify-between gap-1 rounded-2xl">
                     <span className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Bowler</span>
                     <div className="flex gap-3 items-center">
                        <span className="font-semibold text-slate-900">{match.bowler.name}</span>
                        <span className="font-semibold text-slate-900">{formatBowlerFigures(bowlerStats)}</span>
                     </div>
                  </div>
               </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
               {[0, 1, 2, 3, 4, 6].map((r) => (
                  <button
                     key={r}
                     onClick={() => addRun(r)}
                     disabled={!canScoreBall}
                     className="rounded-2xl border bg-white/90 p-3 text-base font-semibold shadow-sm backdrop-blur disabled:opacity-50"
                  >
                     {r}
                  </button>
               ))}
               <button
                  onClick={openWicketDialog}
                  disabled={!canScoreBall}
                  className="col-span-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-600 shadow-sm backdrop-blur disabled:opacity-50"
               >
                  Wicket
               </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
               <button
                  onClick={addWide}
                  disabled={!canScoreBall}
                  className="rounded-2xl border bg-white/90 p-3 text-xs font-medium shadow-sm backdrop-blur disabled:opacity-50"
               >
                  Wide
               </button>

               <button
                  onClick={addNoBall}
                  disabled={!canScoreBall}
                  className="rounded-2xl border bg-white/90 p-3 text-xs font-medium shadow-sm backdrop-blur disabled:opacity-50"
               >
                  No Ball
               </button>

               <button
                  onClick={swapStrike}
                  disabled={!canScoreBall}
                  className="rounded-2xl border border-violet-200 bg-violet-50 p-3 text-xs font-medium text-violet-800 shadow-sm backdrop-blur disabled:opacity-50"
               >
                  Strike Change
               </button>
            </div>

            <div className="rounded-3xl border bg-white/90 p-3 text-xs shadow-sm backdrop-blur">
               <div className="mb-1 flex items-center justify-between">
                  <span className="font-medium">
                     {inningsClosed ? `Last Over (${displayedOverNumber})` : `This Over (${displayedOverNumber})`}
                  </span>
                  {previousOverNumber > 0 && (
                     <button
                        onClick={() => setShowAllOversDialog(true)}
                        className="-mr-2 text-blue-600 font-medium hover:bg-blue-50 px-2 py-0.5 rounded transition-colors"
                     >
                        Previous overs
                     </button>
                  )}
               </div>
               <div className="flex gap-2 flex-wrap">
                  {overBallSlots.map((event, index) =>
                     event ? (
                        <span key={index} className={getBallBadgeClass(event, match.wideExtra, match.noBallExtra)}>
                           {formatBallForOver(event, match.wideExtra, match.noBallExtra)}
                        </span>
                     ) : (
                        <span key={index} className={getEmptyBallBadgeClass()}>
                           &nbsp;
                        </span>
                     ),
                  )}
               </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
               <button
                  onClick={undoLastBall}
                  disabled={!canUndoBall}
                  className="w-full rounded-2xl border bg-white/90 px-4 py-3 text-sm font-medium shadow-sm backdrop-blur disabled:opacity-50"
               >
                  Undo last ball
               </button>
               <button
                  onClick={() => router.push("/match/summary")}
                  className="w-full rounded-2xl border bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-sm"
               >
                  View scorecard
               </button>
            </div>

            {canChangeLiveConfig && (
               <button
                  onClick={openChangeConfigDialog}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white/90 px-4 py-3 text-sm font-medium text-slate-800 shadow-sm backdrop-blur"
               >
                  <Settings2 className="size-4" />
                  Change Config
               </button>
            )}

            {canReselectBatter && (
               <button
                  onClick={reselectBatter}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800 shadow-sm backdrop-blur"
               >
                  <UserCheck className="size-4" />
                  Reselect batsman
               </button>
            )}

            {canReselectBowler && (
               <button
                  onClick={reselectBowler}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-blue-300 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800 shadow-sm backdrop-blur"
               >
                  <CircleDot className="size-4" />
                  Reselect bowler
               </button>
            )}

            {canUndoWicket && (
               <button
                  onClick={undoWicket}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 shadow-sm backdrop-blur"
               >
                  <RotateCcw className="size-4" />
                  Undo wicket
               </button>
            )}

            {canReselectOpeners && (
               <button
                  onClick={() => {
                     setNextInningsStrikerId(match.striker.id);
                     setNextInningsNonStrikerId(match.nonStriker.id);
                     setNextInningsBowlerId(match.bowler.id);
                     setShowReselectOpenersDialog(true);
                  }}
                  className="w-full rounded-2xl border border-green-300 bg-green-50 px-4 py-3 text-sm font-medium text-green-800 shadow-sm backdrop-blur"
               >
                  ↩ Reselect openers & bowler
               </button>
            )}
         </div>

         {waitingForNextBatter && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3">
               <div className="w-full max-w-md rounded-2xl bg-white p-4 shadow-xl">
                  <div className="text-base font-semibold">Select next batsman</div>
                  <div className="mt-1 text-sm text-gray-600">Scoring is paused until the new batsman comes in.</div>

                  <div className="mt-4 grid max-h-72 gap-2 overflow-y-auto">
                     {nextBatters.map((player) => (
                        <button
                           key={player.id}
                           onClick={() => selectNextBatter(player)}
                           className="rounded-xl border border-orange-200 bg-orange-50 px-3 py-3 text-left text-sm font-medium text-orange-950"
                        >
                           {player.name}
                        </button>
                     ))}
                  </div>

                  {nextBatters.length === 0 && (
                     <div className="mt-4 space-y-3">
                        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-700">
                           No batsmen left. The innings should be over.
                        </div>
                        <button
                           onClick={closeCurrentInnings}
                           className="w-full rounded-xl border bg-slate-900 px-4 py-3 text-sm font-medium text-white"
                        >
                           {match.currentInnings === 1 ? "Continue to innings break" : "Finish match"}
                        </button>
                     </div>
                  )}
               </div>
            </div>
         )}

         {showWicketDialog && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3">
               <div className="w-full max-w-lg rounded-2xl bg-white p-4 shadow-xl">
                  <div className="text-base font-semibold">Record wicket</div>
                  <div className="mt-1 text-sm text-gray-600">
                     Choose the dismissal type and add fielding details when needed.
                  </div>

                  <div className="mt-4">
                     <div className="mb-2 text-sm font-medium">Wicket type</div>
                     <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {WICKET_TYPE_OPTIONS.map((option) => (
                           <button
                              key={option.value}
                              onClick={() => handleWicketTypeChange(option.value)}
                              className={`rounded-xl border px-3 py-2 text-sm ${
                                 selectedWicketType === option.value
                                    ? "border-red-600 bg-red-600 text-white"
                                    : "border-slate-300 bg-white"
                              }`}
                           >
                              {option.label}
                           </button>
                        ))}
                     </div>
                  </div>

                  {wicketAllowsDismissedBatterSelection(selectedWicketType) && (
                     <div className="mt-4">
                        <div className="mb-2 text-sm font-medium">Batsman out</div>
                        <div className="flex flex-wrap gap-2">
                           {[match.striker, match.nonStriker].map((player) => (
                              <button
                                 key={player.id}
                                 onClick={() => setDismissedBatterId(player.id)}
                                 className={`rounded-xl border px-3 py-2 text-sm ${
                                    (dismissedBatterId || match.striker.id) === player.id
                                       ? "border-red-600 bg-red-600 text-white"
                                       : "border-slate-300 bg-white"
                                 }`}
                              >
                                 {player.name}
                                 {player.id === match.striker.id ? " *" : ""}
                              </button>
                           ))}
                        </div>
                     </div>
                  )}

                  {wicketNeedsFielder(selectedWicketType) && (
                     <div className="mt-4">
                        <div className="mb-2 text-sm font-medium">{getFielderPrompt(selectedWicketType)}</div>
                        <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto">
                           {bowlingTeamPlayers.map((player) => (
                              <button
                                 key={player.id}
                                 onClick={() => setFielderId(player.id)}
                                 className={`rounded-xl border px-3 py-2 text-sm ${
                                    fielderId === player.id
                                       ? "border-blue-600 bg-blue-600 text-white"
                                       : "border-slate-300 bg-white"
                                 }`}
                              >
                                 {player.name}
                              </button>
                           ))}
                        </div>
                     </div>
                  )}

                  <div className="mt-5 flex gap-2">
                     <button
                        onClick={closeWicketDialog}
                        className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-medium"
                     >
                        Cancel
                     </button>
                     <button
                        onClick={confirmWicket}
                        disabled={wicketNeedsFielder(selectedWicketType) && !fielderId}
                        className="flex-1 rounded-xl border bg-slate-900 px-4 py-3 text-sm font-medium text-white disabled:opacity-50"
                     >
                        Confirm wicket
                     </button>
                  </div>
               </div>
            </div>
         )}

         {waitingForNextBowler && !waitingForNextBatter && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3">
               <div className="w-full max-w-lg rounded-2xl bg-white p-4 shadow-xl">
                  <div className="text-base font-semibold">Select next bowler</div>
                  <div className="mt-1 text-sm text-gray-600">
                     Over complete. Choose a bowler from the fielding team to start the next over.
                  </div>

                  <div className="mt-4 grid max-h-90 gap-2 overflow-y-auto">
                     <div className="grid grid-cols-[minmax(0,2fr)_2.2rem_2.2rem_2.2rem_3.6rem] gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                        <div>Bowler</div>
                        <div className="text-right">O</div>
                        <div className="text-right">R</div>
                        <div className="text-right">W</div>
                        <div className="text-right">Econ</div>
                     </div>
                     {bowlerOptions.map(({ player, stats }) => {
                        const isCurrentBowler = player.id === match.bowler.id;

                        return (
                           <button
                              key={player.id}
                              onClick={() => selectNextBowler(player)}
                              disabled={isCurrentBowler}
                              className={`grid grid-cols-[minmax(0,2fr)_2.2rem_2.2rem_2.2rem_3.6rem] gap-2 rounded-xl border px-3 py-3 text-left text-sm ${
                                 isCurrentBowler
                                    ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
                                    : "border-blue-200 bg-blue-50 text-slate-900"                                                                                               
                              }`}
                           >
                              <div className="min-w-0">
                                 <div className="truncate font-medium">{player.name}</div>
                                 {isCurrentBowler && (
                                    <div className="mt-1 text-[11px] uppercase tracking-[0.18em] opacity-70">Current</div>
                                 )}
                              </div>
                              <div className="text-right font-semibold">{stats.overs}</div>
                              <div className="text-right font-semibold">{stats.runs}</div>
                              <div className="text-right font-semibold">{stats.wickets}</div>
                              <div className="text-right font-semibold">{formatBowlerEconomy(stats.overs, stats.runs)}</div>
                           </button>
                        );
                     })}
                  </div>
               </div>
            </div>
         )}

         {inningsBreak && !showNextInningsSetupDialog && !showChangeConfigDialog && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3">
               <div className="w-full max-w-lg rounded-2xl bg-white p-4 shadow-xl">
                  <div className="text-base font-semibold">Innings summary</div>
                  <div className="mt-1 text-sm text-gray-600">
                     {getTeamLabel(match, match.battingTeam)} finished at {scoreText} in {match.overs}.{match.balls} overs.
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-center">
                     <div>
                        <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Runs</div>
                        <div className="mt-1 text-lg font-semibold text-slate-950">{match.score}</div>
                     </div>
                     <div>
                        <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Wickets</div>
                        <div className="mt-1 text-lg font-semibold text-slate-950">{match.wickets}</div>
                     </div>
                     <div>
                        <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">Target</div>
                        <div className="mt-1 text-lg font-semibold text-slate-950">{match.target}</div>
                     </div>
                  </div>

                  <div className="mt-4 grid gap-2">
                     <button
                        onClick={() => setShowNextInningsSetupDialog(true)}
                        className="w-full rounded-xl border bg-slate-900 px-4 py-3 text-sm font-medium text-white"
                     >
                        Start New Innings
                     </button>
                     {canChangeLiveConfig && (
                        <button
                           onClick={openChangeConfigDialog}
                           className="w-full rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
                        >
                           Change Overs
                        </button>
                     )}
                     <div className="grid grid-cols-2 gap-2">
                        <button
                           onClick={undoLastBall}
                           disabled={!canUndoBall}
                           className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium disabled:opacity-50"
                        >
                           Undo Last Ball
                        </button>
                        <button
                           onClick={undoWicket}
                           disabled={!canUndoWicket}
                           className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 disabled:opacity-50"
                        >
                           <RotateCcw className="size-4" />
                           Undo Last Wicket
                        </button>
                     </div>
                  </div>
               </div>
            </div>
         )}

         {(showNextInningsSetupDialog || showReselectOpenersDialog) && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3">
               <div className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
                  <div className="flex justify-between items-center border-b px-4 py-4">
                     <div>
                        <div className="text-base font-semibold">
                           {showNextInningsSetupDialog ? "Start next innings" : "Reselect openers"}
                        </div>
                        {showNextInningsSetupDialog && (
                           <div className="mt-1 text-sm text-gray-600">
                              Target: {match.target} | {getTeamLabel(match, nextInningsBattingTeam)} need {match.target ?? 0} runs
                              in {match.oversPerInnings} overs.
                           </div>
                        )}
                     </div>
                     {showReselectOpenersDialog && (
                        <button
                           onClick={() => setShowReselectOpenersDialog(false)}
                           className="rounded-full p-2 hover:bg-slate-100 flex items-center justify-center transition-colors"
                           aria-label="Close"
                        >
                           ✕
                        </button>
                     )}
                  </div>

                  <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
                     <div>
                        <div className="mb-2 text-sm font-medium">Striker</div>
                        <div className="flex flex-wrap gap-2">
                           {nextInningsBatters.map((player) => (
                              <button
                                 key={player.id}
                                 onClick={() => setNextInningsStrikerId(player.id)}
                                 className={`rounded-xl border px-3 py-2 text-sm ${
                                    nextInningsStrikerId === player.id
                                       ? "border-green-600 bg-green-600 text-white"
                                       : "border-slate-300 bg-white"
                                 }`}
                              >
                                 {player.name}
                              </button>
                           ))}
                        </div>
                     </div>

                     <div>
                        <div className="mb-2 text-sm font-medium">Non-striker</div>
                        <div className="flex flex-wrap gap-2">
                           {nextInningsBatters
                              .filter((player) => player.id !== nextInningsStrikerId)
                              .map((player) => (
                                 <button
                                    key={player.id}
                                    onClick={() => setNextInningsNonStrikerId(player.id)}
                                    className={`rounded-xl border px-3 py-2 text-sm ${
                                       nextInningsNonStrikerId === player.id
                                          ? "border-green-600 bg-green-600 text-white"
                                          : "border-slate-300 bg-white"
                                    }`}
                                 >
                                    {player.name}
                                 </button>
                              ))}
                        </div>
                     </div>

                     <div>
                        <div className="mb-2 text-sm font-medium">Opening bowler</div>
                        <div className="flex flex-wrap gap-2">
                           {nextInningsBowlers.map((player) => (
                              <button
                                 key={player.id}
                                 onClick={() => setNextInningsBowlerId(player.id)}
                                 className={`rounded-xl border px-3 py-2 text-sm ${
                                    nextInningsBowlerId === player.id
                                       ? "border-blue-600 bg-blue-600 text-white"
                                       : "border-slate-300 bg-white"
                                 }`}
                              >
                                 {player.name}
                              </button>
                           ))}
                        </div>
                     </div>
                  </div>

                  <div className="border-t bg-white px-4 py-4">
                     {showNextInningsSetupDialog && (
                        <div className="mb-3 text-xs text-gray-500">
                           Select striker, non-striker, and opening bowler to continue.
                        </div>
                     )}
                     <button
                        onClick={handleConfirmInningsSetup}
                        disabled={!canStartNextInnings}
                        className="w-full rounded-xl border bg-slate-900 px-4 py-3 text-sm font-medium text-white disabled:opacity-50"
                     >
                        {showNextInningsSetupDialog ? "Start innings 2" : "Confirm reselection"}
                     </button>
                  </div>
               </div>
            </div>
         )}

         {showChangeConfigDialog && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3">
               <div className="w-full max-w-md rounded-2xl bg-white p-4 shadow-xl">
                  <div className="flex items-start justify-between gap-3">
                     <div>
                        <div className="text-base font-semibold">Change Config</div>
                        <div className="mt-1 text-sm text-gray-600">Overs can be changed while the first innings is active.</div>
                     </div>
                     <button
                        onClick={() => setShowChangeConfigDialog(false)}
                        className="rounded-full p-2 hover:bg-slate-100 flex items-center justify-center transition-colors"
                        aria-label="Close"
                     >
                        x
                     </button>
                  </div>

                  <div className="mt-4 space-y-3">
                     <label className="block space-y-2">
                        <span className="text-sm font-medium text-slate-700">Overs per innings</span>
                        <input
                           type="number"
                           min={minimumConfigOvers}
                           value={configOvers}
                           onChange={(event) => setConfigOvers(event.target.value)}
                           className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none transition focus:border-amber-500"
                        />
                        {configOversError && <span className="block text-xs font-medium text-red-600">{configOversError}</span>}
                     </label>

                     <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
                        <input
                           type="checkbox"
                           checked={configWideExtra}
                           onChange={(event) => setConfigWideExtra(event.target.checked)}
                           className="size-4 rounded"
                        />
                        <span className="min-w-0 flex-1">Wide gives extra run</span>
                        <span className="shrink-0 text-[11px] uppercase tracking-[0.18em] text-slate-400">UI only</span>
                     </label>

                     <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
                        <input
                           type="checkbox"
                           checked={configNoBallExtra}
                           onChange={(event) => setConfigNoBallExtra(event.target.checked)}
                           className="size-4 rounded"
                        />
                        <span className="min-w-0 flex-1">No ball gives extra run</span>
                        <span className="shrink-0 text-[11px] uppercase tracking-[0.18em] text-slate-400">UI only</span>
                     </label>
                  </div>

                  <div className="mt-5 flex gap-2">
                     <button
                        onClick={() => setShowChangeConfigDialog(false)}
                        className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-medium"
                     >
                        Cancel
                     </button>
                     <button
                        onClick={handleSaveConfig}
                        disabled={!canSaveConfig}
                        className="flex-1 rounded-xl border bg-slate-900 px-4 py-3 text-sm font-medium text-white disabled:opacity-50"
                     >
                        Save Config
                     </button>
                  </div>
               </div>
            </div>
         )}

         {showAllOversDialog && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3">
               <div className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b px-4 py-4">
                     <div className="text-base font-semibold">Previous Overs</div>
                     <button
                        onClick={() => setShowAllOversDialog(false)}
                        className="rounded-full p-2 hover:bg-slate-100 flex items-center justify-center transition-colors"
                        aria-label="Close"
                     >
                        ✕
                     </button>
                  </div>

                  <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 bg-slate-50">
                     {allPreviousOversData.map(({ overNum, bowlerName, events, runs, wickets }) => (
                        <div key={overNum} className="rounded-2xl border bg-white p-3 shadow-sm">
                           <div className="flex items-center justify-between mb-2">
                              <div className="font-medium text-sm text-slate-800">
                                 Over {overNum} <span className="text-slate-600 font-normal ml-1">• {bowlerName}</span>
                              </div>
                              <div className="text-xs font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-lg">
                                 {runs} runs {wickets > 0 && `• ${wickets} wkt${wickets > 1 ? "s" : ""}`}
                              </div>
                           </div>
                           <div className="flex gap-1.5 flex-wrap">
                              {events.map((event, index) => (
                                 <span
                                    key={index}
                                    className={getCompactBallBadgeClass(event, match.wideExtra, match.noBallExtra)}
                                 >
                                    {formatBallForOver(event, match.wideExtra, match.noBallExtra)}
                                 </span>
                              ))}
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            </div>
         )}
      </div>
   );
}

const WICKET_TYPE_OPTIONS: { value: WicketType; label: string }[] = [
   { value: "bowled", label: "Bowled" },
   { value: "lbw", label: "LBW" },
   { value: "caught", label: "Caught" },
   { value: "stumping", label: "Stumping" },
   { value: "run_out", label: "Run out" },
   { value: "hit_wicket", label: "Hit wicket" },
   { value: "retired_out", label: "Retired out" },
];

function getTeamLabel(match: { teamA: string; teamB: string }, team: "A" | "B") {
   return team === "A" ? match.teamA : match.teamB;
}

function wicketNeedsFielder(wicketType: WicketType) {
   return wicketType === "caught" || wicketType === "stumping" || wicketType === "run_out";
}

function wicketAllowsDismissedBatterSelection(wicketType: WicketType) {
   return wicketType === "run_out" || wicketType === "retired_out";
}

function getFielderPrompt(wicketType: WicketType) {
   if (wicketType === "caught") {
      return "Caught by";
   }

   if (wicketType === "stumping") {
      return "Stumping by";
   }

   return "Run out by";
}

function getChaseInfo(match: {
   currentInnings: 1 | 2;
   target: number | null;
   score: number;
   oversPerInnings: number;
   overs: number;
   balls: number;
   status: "live" | "innings_break" | "completed";
}) {
   if (match.currentInnings !== 2 || match.target === null) {
      return null;
   }

   const remainingRuns = Math.max(match.target - match.score, 0);
   const ballsBowled = match.overs * BALLS_PER_OVER + match.balls;
   const ballsLeft = Math.max(match.oversPerInnings * BALLS_PER_OVER - ballsBowled, 0);

   if (match.status === "completed" && match.score >= match.target) {
      return {
         summaryText: `Target ${match.target}`,
         resultText: `Target chased successfully`,
      };
   }

   if (match.status === "completed") {
      return {
         summaryText: `Needed ${remainingRuns} from ${ballsLeft} balls`,
         resultText: `Innings closed ${remainingRuns} short`,
      };
   }

   return {
      summaryText: `Need ${remainingRuns} runs from ${ballsLeft} balls`,
      resultText: "",
   };
}

function getEventsForOver(events: BallEvent[], overNumber: number) {
   let computedOver = 1;
   let legalBallsInOver = 0;
   const result: BallEvent[] = [];

   for (const event of events) {
      const eventOver = event.overNumber ?? computedOver;

      if (eventOver === overNumber) {
         result.push(event);
      }

      if (isLegalDelivery(event)) {
         legalBallsInOver += 1;

         if (legalBallsInOver === BALLS_PER_OVER) {
            computedOver += 1;
            legalBallsInOver = 0;
         }
      }
   }

   return result;
}

function getOverBallSlots(events: BallEvent[]) {
   const extraBallCount = events.filter((event) => !isLegalDelivery(event)).length;
   const slotCount = BALLS_PER_OVER + extraBallCount;
   return Array.from({ length: slotCount }, (_, index) => events[index] ?? null);
}

function getAvailableNextBatters(match: {
   battingTeam?: "A" | "B";
   playersA: Player[];
   playersB: Player[];
   striker: Player;
   nonStriker: Player;
   dismissedPlayerIds?: string[];
}) {
   const battingTeam = resolveBattingTeam(match);
   const battingPlayers = battingTeam === "A" ? match.playersA : match.playersB;
   const dismissedPlayerIds = match.dismissedPlayerIds ?? [];

   return battingPlayers.filter(
      (player) => player.id !== match.striker.id && player.id !== match.nonStriker.id && !dismissedPlayerIds.includes(player.id),
   );
}

function getBowlingTeamPlayers(match: {
   battingTeam?: "A" | "B";
   playersA: Player[];
   playersB: Player[];
   striker: Player;
   nonStriker: Player;
}) {
   const battingTeam = resolveBattingTeam(match);
   return battingTeam === "A" ? match.playersB : match.playersA;
}

function resolveBattingTeam(match: {
   battingTeam?: "A" | "B";
   playersA: Player[];
   playersB: Player[];
   striker: Player;
   nonStriker: Player;
}) {
   if (match.battingTeam) {
      return match.battingTeam;
   }

   const strikerInA = match.playersA.some((player) => player.id === match.striker.id);
   const nonStrikerInA = match.playersA.some((player) => player.id === match.nonStriker.id);

   if (strikerInA || nonStrikerInA) {
      return "A";
   }

   return "B";
}

function getCurrentBatterStats(battingRows: Player[], events: BallEvent[], strikerId: string, nonStrikerId: string) {
   const activeIds = new Set([strikerId, nonStrikerId]);
   const stats = Object.fromEntries(battingRows.map((player) => [player.id, { runs: 0, balls: 0 }])) as Record<
      string,
      { runs: number; balls: number }
   >;

   for (const event of events) {
      if (!event.facedById || !activeIds.has(event.facedById)) {
         continue;
      }

      stats[event.facedById].runs += event.runs;

      if (isLegalDelivery(event)) {
         stats[event.facedById].balls += 1;
      }
   }

   return stats;
}

function getCurrentBowlerStats(events: BallEvent[], bowlerId: string, wideExtra: boolean, noBallExtra: boolean) {
   let legalBalls = 0;
   let runs = 0;
   let wickets = 0;

   for (const event of events) {
      if (event.bowledById !== bowlerId) {
         continue;
      }

      runs += getTotalRunsForBall(event, { wideExtra, noBallExtra });

      if (isLegalDelivery(event)) {
         legalBalls += 1;
      }

      if (event.isWicket && wicketCountsForBowler(event.wicketType)) {
         wickets += 1;
      }
   }

   return {
      overs: `${Math.floor(legalBalls / BALLS_PER_OVER)}.${legalBalls % BALLS_PER_OVER}`,
      runs,
      wickets,
   };
}

function formatBowlerFigures(stats: { overs: string; runs: number; wickets: number }) {
   return `${stats.overs} (${stats.runs}) / ${stats.wickets}`;
}

function formatBowlerEconomy(overs: string, runs: number) {
   const [completedOvers, balls] = overs.split(".").map(Number);
   const totalBalls = completedOvers * BALLS_PER_OVER + balls;

   if (!totalBalls) {
      return "0.00";
   }

   return ((runs * BALLS_PER_OVER) / totalBalls).toFixed(2);
}

function formatBallForOver(event: BallEvent, wideExtra: boolean, noBallExtra: boolean) {
   if (event.isWicket) {
      if (event.wicketType === "retired_out") {
         return "RO";
      }

      return event.extraType ? `${getExtraLabel(event, wideExtra, noBallExtra)}+W` : "W";
   }

   if (event.extraType) {
      const label = getExtraLabel(event, wideExtra, noBallExtra);
      return event.runs > 0 ? `${label}+${event.runs}` : label;
   }

   return String(event.runs);
}
function getExtraLabel(event: BallEvent, wideExtra: boolean, noBallExtra: boolean) {
   const extraRuns = getTotalRunsForBall(event, { wideExtra, noBallExtra });

   if (event.extraType === "wide") {
      return extraRuns > event.runs ? "WD" : "Wide";
   }

   if (event.extraType === "no-ball") {
      return extraRuns > event.runs ? "NB" : "No Ball";
   }

   return String(event.runs);
}

function getBallBadgeClass(event: BallEvent, wideExtra: boolean, noBallExtra: boolean) {
   const baseClass = "flex h-10 min-w-10 items-center justify-center rounded-full border px-2 text-sm font-semibold";

   if (event.isWicket) {
      return `${baseClass} border-red-700 bg-red-600 text-white`;
   }

   if (event.extraType === "wide") {
      return `${baseClass} border-amber-600 bg-amber-100 text-amber-900`;
   }

   if (event.extraType === "no-ball") {
      return `${baseClass} border-sky-600 bg-sky-100 text-sky-900`;
   }

   const totalRuns = getTotalRunsForBall(event, { wideExtra, noBallExtra });

   if (totalRuns >= 4) {
      return `${baseClass} border-green-700 bg-green-600 text-white`;
   }

   if (totalRuns === 0) {
      return `${baseClass} border-slate-300 bg-slate-100 text-slate-700`;
   }

   return `${baseClass} border-blue-300 bg-blue-50 text-blue-800`;
}

function getEmptyBallBadgeClass() {
   return "flex h-10 min-w-10 items-center justify-center rounded-full border border-dashed border-slate-300 bg-white px-2 text-sm";
}

function getCompactBallBadgeClass(event: BallEvent, wideExtra: boolean, noBallExtra: boolean) {
   const baseClass = "flex h-7 min-w-7 items-center justify-center rounded-full border px-1.5 text-[11px] font-medium";

   if (event.isWicket) {
      return `${baseClass} border-red-200 bg-red-50 text-red-600`;
   }

   if (event.extraType === "wide") {
      return `${baseClass} border-amber-200 bg-amber-50 text-amber-700`;
   }

   if (event.extraType === "no-ball") {
      return `${baseClass} border-sky-200 bg-sky-50 text-sky-700`;
   }

   const totalRuns = getTotalRunsForBall(event, { wideExtra, noBallExtra });

   if (totalRuns >= 4) {
      return `${baseClass} border-green-200 bg-green-50 text-green-700`;
   }

   if (totalRuns === 0) {
      return `${baseClass} border-slate-200 bg-slate-50 text-slate-500`;
   }

   return `${baseClass} border-slate-200 bg-white text-slate-700`;
}
