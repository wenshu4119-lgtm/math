import { priorSiteAsset } from './src/site-shell.mjs';
import { reviewedBankQuestion } from './src/reviewed-curriculum.mjs';
import {teacherWorkload} from './src/art-workload.mjs';
import { deliverySummary, completionCheck } from './src/lesson-fulfilment.mjs';
// 考点消灯｜自主提分规划与学习效果检测系统 (mrxu.uk)
// Cloudflare Worker 后端引擎：版权接口隔离 + 常量时间访问校验 + AI仅抽题干结构红线 + 三大业务引擎API
// 严禁修改 wrangler.jsonc 项目名 muddy-wildflower-44b9；拍卷识图仅提取印刷题干结构。

import {
  buildEnglishDailyPassData,
  buildEnglishLessonHandoutDocx
} from './gaokao-english-engine.mjs';

import {
  STUDIO_META,
  ZHONGKAO_REGIONS,
  GAOKAO_PROVINCES,
  ART_PROVINCE_FORMULAS,
  ART_PRESET_RATIOS,
  ART_SCHOOL_CUTOFFS,
  getGaokaoSchoolsFor,
  calculateArtCultureTarget,
  calculateEnrollmentPlan,
  generateMasterCommentary
} from './region-data.mjs';

import {
  DEFAULT_TRAFFIC_THRESHOLDS,
  SUBJECT_ORDER,
  FULL_MANUAL_CATALOG,
  getPublicCatalogPayload,
  findManualNodeById,
  resolveSeniorEnglishRelatedNodeIds,
  SENIOR_EN_WRITING_APPLIED_NODES,
  SENIOR_EN_WRITING_CONT_NODES,
  SENIOR_POLITICS_BOOK_GROUPS,
  findPoliticsBookByChapterOrNodeId,
  computeTrafficLight,
  summarizeSubjectStats,
  buildLightClearPack,
  buildPaperPrompt
} from './manual-catalog.mjs';

import {
  allowsCrossStagePool,
  assembleManualExam,
  swapExamQuestion,
  assembleAiExam
} from './exam-engine.mjs';

import {
  splitAndClassifyDocument,
  runDeepBankDeduplication,
  computeTextHash,
  computeSemanticSignature,
  retrieveTopKManualNodes,
  aiSelectBestNodesForQuestions,
  cleanQuestionAnalysisForMatching
} from './question-ingestor.mjs';

import {
  normalizeEnglishStudyPayload,
  inspectEnglishEnrichmentQuality,
  inspectSeniorEnglishTwoPartSixModules,
  inspectSeniorEnglishThreeDimNineModules,
  mergeEnglishNoteContent,
  normalizeHistoryStudyPayload,
  inspectSeniorHistoryEnrichmentQuality,
  computeHistoryStudyCharCount,
  normalizePoliticsStudyPayload,
  inspectSeniorPoliticsEnrichmentQuality,
  computePoliticsStudyCharCount,
  inspectSeniorGeoEnrichmentQuality,
  validateQuestionQualityGate
} from './question-quality-gate.mjs';
import {
  computeFourSubjectsDiagnostic,
  buildOvernightSubjectPrompts,
  validateOvernightGeneratedSubjectPayload
} from './overnight-subject-bank.mjs';

import {
  parseMathJsonLenient,
  pickRelatedSeniorMathNodes,
  normalizeMathStudy9Dim,
  inspectSeniorMath9DimQuality,
  nodeBenefitsFromSvg,
  buildMath9DimPrompts,
  hasBalancedKatexDelimiters
} from './math-study-9dim.mjs';

import { createAiService, AiServiceError } from './ai-service.mjs';
import {
  ensureAiTables,
  getAdminAiStatus,
  updateAdminAiConfig,
  getAdminAiReportData,
  runIdempotentOperation
} from './ai-budget-store.mjs';
import {
  ensureAiUserGuardrailTables,
  listAdminTierQuotas,
  saveAdminTierQuota,
  getAdminStudentQuota,
  saveAdminStudentQuotaOverride
} from './src/ai-user-guardrails.mjs';
import {
  PARENT_PROMO_COPY,
  SUBJECT_LABELS,
  SUBJECT_COMBOS,
  ART_TIER_CONFIG,
  ART_DEMO_PRESETS,
  classifyArtBaselineTier,
  computeDynamicDifficultyMix,
  resolveComboSubjects,
  getSeniorCatalogTree,
  buildExamStrategyFromMastery,
  serializeExamStrategy,
  computeCatalogProgress,
  buildArtSprintCalendar,
  scheduleOfflineLessons,
  computeHardWorkloadBudget,
  assignQuestionsToCalendar,
  evaluateDailyGrading,
  computeProjectedScoreRange,
  estimateDefaultSubjectBaselines,
  normalizeSubjectBaselines,
  buildSubjectScoreStrategyTable,
  applyStrategyWeightsToCalendar,
  getEnrichedQuestionGraph,
  loadQuestionPoolsForSubjects,
  hydrateTaskQuestions,
  buildDeepStudyDigest,
  buildRemedyPack,
  recalculateProfileMetrics,
  applyRedLightDecisionInD1,
  safeParseJsonArray,
  safeParseJsonObj,
  defaultTodayShanghaiIso,
  formatArtProfileRow,
  formatArtTaskRow
} from './art-sprint-engine.mjs';
import {
  getTeacherPrepQueue,
  markTaskLecturedAndDispatchReclear,
  gradeReclearTask,
  deriveErrorRecitationForWrongQuestions,
  getOrSeedDailyRecitation,
  addHighlightedRecitationItem,
  verifySingleRecitationItem,
  listStageMocks,
  generateStageMockExam,
  gradeStageMockExam,
  recordExternalMockPaper,
  formatMockRow,
  loadPassedRecitationNodeIds,
  computeLessonInventory,
  saveProfileNodeMastery,
  adjustRemainingLessonsAndReschedule,
  buildOrLoadDailyTaskPacket,
  saveDailyTaskPacket,
  searchQuestionsForTaskEdit,
  updateSingleDayScheduleAndTasks,
  getQuestionFullDeepStudyAndTrackView,
  saveArtMicroNote,
  getYesterdayFullVerifyHub,
  verifyYesterdayQuestionItem,
  applyNextStageHandoffInD1,
  getWrongBookAndStubbornZone,
  submitStubbornPassAttempt,
  updateWrongBookTeacherNote
} from './art-sprint-loops.mjs';
import {
  buildProposalDocx,
  buildTaskPacketDocx,
  buildSlotTaskDocx,
  buildMockExamDocx,
  buildMockReportDocx,
  buildGenericDocx,
  buildTargetedHandoutDocx,
  buildLightProgressReportDocx,
  buildLightCategoryListDocx,
  buildNodeStudyHandoutDocx,
  buildWrongBookHandbookDocx,
  buildTeacherDispatchHandoutDocx,
  buildGuestSampleNineDimDocx,
  buildSceneHandoutDocx,
  buildScoreLessonHandoutDocx
} from './art-docx-exports.mjs';
import {
  submitTeacherHelpRequest,
  getStudentHelpAndDispatches,
  getAdminRedDispatchBoard,
  generateTeacherDispatchHandout,
  getDispatchHandoutById,
  scopeDispatchHandoutToStudent,
  submitDispatchAcceptance,
  applyTargetScoreTierLock,
  getDailyRuminationStatus,
  completeDailyRumination,
  saveBattleReport,
  buildSceneBattleReport,
  getBattleReportById,
  generateMemberCodes,
  listMemberCodes,
  redeemMemberCode,
  verifyMemberCodeAccess,
  getMemberStatusAndAlerts,
  getGuestQuickTestQuestions,
  buildGuestSampleNineDimHandout,
  getFiveSubjectRecitationPack,
  buildSceneHandoutData,
  buildScoreLessonHandout
} from './combat-upgrade-engine.mjs';
import {
  checkSceneRumination, enforceSceneScope, listSceneAccounts, loadSceneAccount, normalizeUserScene, resolveGuestToken,
  saveGuestSceneProfile, sceneAccount, updateSceneAccount
} from './scene-routing.mjs';
import { assignSceneRecitation, syncScenePracticeWrongs } from './scene-recitation.mjs';
import { mathLedger } from './src/cockpit-live/math-ledger.mjs';
import { englishPath,englishRoute,decorateEnglish,checkEnglish } from './src/english-a/routes.mjs';
import { attachToMath,attachToWorkspace } from './src/english-a/switch.mjs';
import { handleSix, SIX_PATH, pilotShell } from './src/cockpit-live/six-subjects.mjs';
import { checkAction, submissions, submitPending } from './src/ai403.mjs';
import { submitTrainingResult, TRAINING_QUESTION_SQL } from './src/training-results.mjs';
import { normalizeJuniorRelatedKnowledge } from './junior-math-catalog.mjs';
import { buildQbankPitfallHandbook, exportQbankPaper, getQbankPaper, getQbankQuestion, invalidateQbankCache,
  listQbankCatalog, QBANK_USABLE_SQL, listQbankQuestions } from './qbank-library.mjs';
import { ART_FOUNDATION_QUESTION_SQL, getQbankStats, gradeQbankAnswer, isArtFoundationQuestion, isQbankObjective,
  submitQbankPractice } from './qbank-practice.mjs';
import { verifyQbankProof } from './qbank-proof.mjs';
import { checkTrialAllowance, withTrialAllowance } from './src/trial-allowance.mjs';
import { prepareGuestFunnelLead } from './src/enrollment-funnel.mjs';
import { handleParentShare, isParentShareApiPath, isParentSharePage } from './src/parent-share.mjs';
import { captureArtParentReports, handleArtParentApi, isArtParentApiPath } from './src/art-parent-reports.mjs';
import { handleStudentReviewQueue } from './src/student-review-queue.mjs';
import { listLessonReservations, writeLessonReservation, translateReservationError, hasLessonAssignments, readSchoolBusy, ownTeachingDay } from './src/lesson-reservations.mjs';
import { resumeStudentCleanups } from './src/student-cleanup.mjs';
import { handleR2BackupApi, isR2BackupApiPath, WEEKLY_BACKUP_CRON, writeWeeklyD1Backup } from './src/weekly-r2-backup.mjs';
import { buildClozeForRecitationItem, enrichAndOrderRecitationEntry } from './art-recitation-pack.mjs';
import { getAssignedRecitationMaterial, loadOfflineRecitationPack, recitationSummary, syncOfflineRecitation } from './src/offline-recitation.mjs';
import { getPresetRecitation,withExplicitRecitationFields } from './preset-recitation.mjs';
import { generateDynamicStudyPlan, getDynamicStudyPlan, adjustDynamicStudyPlan, completeDynamicPlanActivity,
  getDynamicPlanLesson, completeDynamicPlanLesson, getAssignedPlanRecitations, readLockedTargetScore, dynamicPlanSubject } from './dynamic-plan-store.mjs';
import {scopeForFamily} from './src/family-week.mjs';
import {teacherPhase} from './src/stage-growth.mjs';
import { buildFamilyReportDocx, loadFamilyPhaseMocks, loadFamilyReport, loadParentReport, recordFamilyPhaseGrade, signParentReport } from './family-report.mjs';
import { buildZipStore } from './docx-builder.mjs';
import { isLibraryPath,handleLibrary } from './src/content-library.mjs';
import { guardTeachingExport, teachingFile, attachExportGrant } from './src/content-library-exports.mjs';
import {
  archiveExpiredMemberships, createActivationCodes as createFamilyCodes, isRbacAccessCode, legacyStudentHasNamedAccount, listRbacAccounts, resolveRbacAccount, writeRbacAccount,
  listRoleStudents as listParentStudents, requireRoleStudent as requireParentStudent
} from './rbac-account-store.mjs';
import { pendingTeacherReviews, applyTeacherReview } from './src/teacher-review.mjs';
import { worksheet, deliveryState, handleMaterial } from './src/lesson-materials.mjs';
import { gradeRevision, buildTeacherLesson, teacherLink, confirmTeacherLesson, loadTeacherRoster, loadTeacherStudent, recordTeacherAcceptance,
  recordTeacherFeedback, teacherBurstWord, teacherLessonWord, markTeacherLessonViewed,
  readTeacherLessonClosure, closeTeacherLessonLights } from './teacher-portal.mjs';
import { accountRoleDenied, accountServiceFailure, bindParentAccount, cookieSession, guardUnifiedApi, guardWorkspace,
  handleUnifiedAccountApi, unifiedMembershipRequired } from './src/unified-account-api.mjs';
import { memberAccessCodeIsCurrent, resolveManagedLegacyStudent } from './src/admin-student-profile.mjs';
import { getTeacherClassroomLights, getTeacherLessonOutcomes } from './teacher-classroom-store.mjs';
import { variantSession,teacherVariant,teacherVariantTodos,reteachQueue } from './src/variant-review.mjs';
import { variantQueue } from './src/variant-store.mjs';
import { getStudentBlindOverview, guardActiveBlindQuestions, runStudentBlindPractice } from './student-blind-practice.mjs';
import { ART_FOUNDATION_SUBJECTS, findKnowledgeCards, listStudentFoundation, loadArtFoundationProcessFigures,
  resolveKnowledgeNode } from './art-foundation.mjs';
import { ART_100D_API_PREFIX, handleArt100d } from './src/art-100d.mjs';
import { ART_120D_API_PREFIX, handleArt120d } from './src/art-120d.mjs';
import { ART_120D_EXPLANATION_BUILD_PATH, handleArt120dExplanationBuild } from './src/art-120d-explanation-build.mjs';
import { ART_MOCK_API_PREFIX, ADMIN_ART_MOCK_API_PREFIX, handleArtMock } from './src/art-mock.mjs';
import { CLASSICS_PREFIX,handleClassics,teacherClassicPlan,adminClassicPlan } from './src/art-classics.mjs';
import { isArtMaterialsPath,handleArtMaterials } from './src/art-teacher-materials.mjs';
import { getTeacherRoundProgress } from './src/art-round-progress.mjs';
import { teacherSubjectLevel } from './src/art-subject-levels.mjs';
import { ART_STUDY_CYCLE_API, handleArtStudyCycle } from './src/art-study-cycle.mjs';
import { handleArtLearning } from './src/art-learning.mjs';
import { ART_WEEKLY_API_PREFIX, ADMIN_ART_WEEKLY_API_PREFIX, handleArtWeekly } from './src/art-weekly-exams.mjs';
import { GAOKAO_WEEKLY_API_PREFIX, ADMIN_GAOKAO_WEEKLY_API_PREFIX, handleArtGaokaoWeekly } from './src/art-gaokao-weekly.mjs';
import { ART_TEACHING_API_PREFIX, handleArtTeaching } from './src/art-weekly-staff.mjs';
import { ART_LESSON1_KICKOFF_TYPE, buildArtLesson1Kickoff, buildArtLesson1KickoffDocx, listArtLesson1KickoffOptions } from './art-lesson1-kickoff.mjs';
import {
  KNOWLEDGE_MANUAL_TYPE, applyViewerKnowledgeCatalog, buildKnowledgeChapterManual, getBaseKnowledgeCatalog,
  getKnowledgeCatalog, getKnowledgeDetail, getKnowledgeQuestionReferences, getKnowledgeSectionDetail,
  getKnowledgeViewer, listKnowledgeCards, writeKnowledgeState
} from './knowledge-hub.mjs';
import { loadAdminWorkbench } from './admin-workbench.mjs';
import { SUMMARY_PATH, handleAdminSummary } from './src/admin-summary.mjs';
import { loadWorkbenchNotices } from './workbench-notices.mjs';
import { handleDeepTutorQa, isDeepTutorStaffRead } from './src/deeptutor-qa-api.mjs';
import { handleContentFeedback, isContentFeedbackPath } from './src/content-feedback.mjs';
import { serveArtEnrollment, serveEnrollmentPage } from './src/enrollment-page.mjs';
import { handleArtReferral, isArtReferralPath } from './src/art-referrals.mjs';
import { handleArtGuestTrial, isArtGuestTrialPath, serveArtGuestTrial } from './src/art-guest-trial.mjs';
import { ART_GUEST_COURSE_PREFIX, handleArtGuestCourse } from './src/art-guest-course.mjs';
import { siteAssetVersions } from './src/site-asset-versions.mjs';
import { hasSiteSession, isMainSiteHost, isPublicHome, publicArtGuestShell, publicHome, staticAssetCache } from './src/site-shell.mjs';
import {cockpitRoute,workspaceLink,afterCourse} from './src/cockpit-live/gateway.mjs';
import {fiveCron} from './src/cockpit-live/five-steps.mjs';
import {targetPlan} from './src/target-plan.mjs';
import {activateWeeklyHandovers} from './src/cockpit-live/weekly-handover.mjs';
import { handleSeniorMathHandouts, isSeniorMathHandoutPath } from './src/senior-math-handouts.mjs';
import { manualQuestionAction } from './src/manual-question-admin.mjs';
import { getManualQuestionImage } from './src/manual-main-bank.mjs';
import { GLOBAL_SEARCH_PATHS, handleGlobalSearch } from './src/global-search.mjs';
import * as enrollmentApi from './src/enrollment-api.mjs';
import { archiveStudentFile, canArchiveForStudent, handleStudentFileArchive, isPrivateStudentFileKey,
  isStudentFileArchivePath, prepareStudentFileArchive, privateStudentFileKey, putPrivateStudentFile,
  readPrivateStudentFile } from './src/student-file-archive.mjs';
import { getMembershipAccess, handleMembershipRequest, isMembershipProtectedRoute, isRegisteredStudentToken,
  membershipAllows, membershipGrantLabels, membershipRequired, membershipSubjectKeys, resolveRegisteredStudent } from './src/membership-api.mjs';
import {
  syncProfileLightTable,
  getProfileLightSummary,
  queryProfileLightNodes,
  clearLightNodesInD1,
  demoteNodesToRedInD1,
  getLessonNodeTagsForTask,
  syncTaskQuestionsToTargetNodes,
  generateTargetedHandoutData,
  getNodeStudyPreview,
  buildLightProgressReportPayload,
  buildLightCategoryListPayload,
  buildBenchmarkOverallProgress,
  computeOverallCombatProgress
} from './art-light-table.mjs';

const POINTS_RULES = Object.freeze({
  self_study: { kb_doc: 2, light_pack: 5, smart_exam: 8, report_export: 3 },
  qa_tutoring: {
    full_package_base: 30,
    single_question_base: 8,
    per_15min_extra: 4,
    grade_factor: { junior: 1.0, senior: 1.2 }
  },
  periodic_eval: { base_cost: 15 },
  referral: { register_bonus: 20, invitee_welcome: 10, consume_rebate_rate: 0.10 },
  withdrawal: { min_points: 200, yuan_per_point: 0.5 },
  milestones: { light_clear_share: 15, report_share: 15, team_unlock_cost: 20, milk_tea_voucher_cost: 120 }
});

const initializedD1Dbs = new WeakSet();

const STANDARD_EN_CATEGORIES = new Set([
  '阅读理解',
  '七选五',
  '完形填空',
  '语法填空',
  '应用文写作',
  '读后续写'
]);

function extractEnglishQuestionMeta(row, enStudy = null) {
  const src = String(row.source_file_name || row.sourceFileName || '').trim();
  const stem = String(row.stem_text || row.stem || '');
  const qType = String(row.question_type || row.questionType || '').trim();
  const nid = String(row.manual_node_id || row.manualNodeId || '').trim();
  const studyMeta = (enStudy && typeof enStudy === 'object' && enStudy.meta && typeof enStudy.meta === 'object') ? enStudy.meta : {};
  const yearMatch = src.match(/(20\d{2})/) || stem.match(/(20\d{2})\s*年/);
  const year = String(row.paper_year || studyMeta.year || (yearMatch ? yearMatch[1] : '') || '真题').trim();

  let paperType = String(row.paper_region || studyMeta.paperType || studyMeta.region || '').trim();
  if (!paperType) {
    if (/新课标\s*[IⅠ1]卷|全国\s*[IⅠ1]卷/.test(src)) paperType = '新课标Ⅰ卷 / 全国Ⅰ卷';
    else if (/新课标\s*(?:II|Ⅱ|2)卷|全国\s*(?:II|Ⅱ|2)卷/.test(src)) paperType = '新课标Ⅱ卷 / 全国Ⅱ卷';
    else if (/全国甲卷/.test(src)) paperType = '全国甲卷';
    else if (/全国乙卷/.test(src)) paperType = '全国乙卷';
    else if (/浙江/.test(src)) paperType = /1月/.test(src) ? '浙江1月卷' : '浙江卷';
    else if (/北京/.test(src)) paperType = '北京卷';
    else if (/上海/.test(src)) paperType = '上海卷';
    else if (/天津/.test(src)) paperType = '天津卷';
    else paperType = src.replace(/20\d{2}年?(?:高考)?(?:英语)?(?:试卷)?/g, '').replace(/[（(]解析卷[）)]|\.(?:docx|pdf|json)$/gi, '').trim() || '高考真题卷';
  }

  let enCategory = String(studyMeta.category || '').trim();
  if (!enCategory) {
    if (nid === 'senior_en_c36_i1') enCategory = '阅读理解A篇·应用文';
    else if (nid === 'senior_en_c36_i2') enCategory = '阅读理解B篇·记叙文';
    else if (nid === 'senior_en_c36_i3') enCategory = '阅读理解D篇·说明文';
    else if (nid === 'senior_en_c36_i4') enCategory = '阅读理解C篇·议论文';
    else if (nid === 'senior_en_c36_i5' || qType === '七选五' || /七选五|多余选项/.test(stem)) enCategory = '七选五';
    else if (nid === 'senior_en_c36_i6' || qType === '完形填空' || (/___41___/.test(stem) && /\b41\.\s+A\./.test(stem))) enCategory = '完形填空';
    else if (nid === 'senior_en_c36_i7' || qType === '语法填空' || qType === '填空') enCategory = '语法填空';
    else if (SENIOR_EN_WRITING_CONT_NODES.includes(nid) || qType === '读后续写' || /读后续写|Paragraph\s*1\s*[:：]/i.test(stem)) enCategory = '读后续写';
    else if (SENIOR_EN_WRITING_APPLIED_NODES.includes(nid) || qType === '应用文写作' || qType === '写作' || /假定你是|写一封|演讲稿|书面表达/.test(stem)) enCategory = '应用文写作';
    else if (STANDARD_EN_CATEGORIES.has(qType)) enCategory = qType;
    else enCategory = '阅读理解';
  }

  let enCategoryGroup = enCategory;
  if (/^阅读理解[ABCD]篇/.test(enCategory) || enCategory === '阅读理解') {
    enCategoryGroup = '阅读理解';
  }
  return { year, paperType, enCategory, enCategoryGroup };
}

function matchesEnglishCategoryFilter(meta, row, filterVal) {
  const tf = String(filterVal || '').trim();
  if (!tf || tf === 'all') return true;
  const cat = String(meta?.enCategory || '');
  const grp = String(meta?.enCategoryGroup || '');
  const qt = String(row?.question_type || row?.questionType || '').trim();
  if (tf === '阅读理解') {
    return grp === '阅读理解' || cat.startsWith('阅读理解') || qt === '阅读理解';
  }
  if (STANDARD_EN_CATEGORIES.has(tf)) {
    return cat === tf || cat.startsWith(tf) || qt === tf;
  }
  const isChoice = !/非选/.test(qt) && /选|判断|完形|七选五|阅读理解/.test(qt);
  const isBlank = (/填空/.test(qt) && !/完形/.test(qt));
  if (tf === '选择') return isChoice;
  if (tf === '填空') return isBlank;
  if (tf === '大题' || tf === '解答') return !isChoice && !isBlank;
  return qt === tf || cat.startsWith(tf);
}

function buildSqlQuestionTypeClause(rawQtype) {
  const tf = String(rawQtype || '').trim();
  if (!tf || tf === 'all') return '';
  if (tf === '选择' || tf === '选择题') {
    return "(question_type NOT LIKE '%非选%' AND (question_type LIKE '%选%' OR question_type LIKE '%判断%' OR question_type LIKE '%完形%' OR question_type LIKE '%七选五%'))";
  }
  if (tf === '填空' || tf === '填空题') {
    return "(question_type LIKE '%填空%' AND question_type NOT LIKE '%完形%')";
  }
  if (tf === '非选择题' || tf === '非选择') {
    return "(question_type LIKE '%非选%' OR (question_type NOT LIKE '%选%' AND question_type NOT LIKE '%判断%' AND question_type NOT LIKE '%完形%' AND question_type NOT LIKE '%七选五%'))";
  }
  if (tf === '大题' || tf === '解答' || tf === '解答/大题') {
    return "(question_type LIKE '%非选%' OR (question_type NOT LIKE '%选%' AND question_type NOT LIKE '%填空%' AND question_type NOT LIKE '%判断%' AND question_type NOT LIKE '%完形%' AND question_type NOT LIKE '%七选五%'))";
  }
  return '';
}

function parseStudyJson(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? normalizeJuniorRelatedKnowledge(parsed) : null;
  } catch (_) {
    return null;
  }
}

async function ensureD1Tables(db) {
  if (!db || initializedD1Dbs.has(db)) return;
  try {
    await db.prepare('SELECT (SELECT 1 FROM user_en_radiation_pool LIMIT 1) AS ready_tbl, (SELECT review_queue_status FROM art_node_light_table LIMIT 1) AS ready_col').all();
    initializedD1Dbs.add(db);
    return;
  } catch (_) { /* 首次建表或补齐增量字段时继续执行完整初始化 */ }
  const stmts = [
    `CREATE TABLE IF NOT EXISTS users (student_id TEXT PRIMARY KEY, user_scene TEXT NOT NULL DEFAULT 'online_member' CHECK (user_scene IN ('junior_burst','senior_burst','senior_full','art_full','zhongkao_full','online_member','qbank_practice')), subject_keys_json TEXT NOT NULL DEFAULT '[]', updated_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS guest_learning_profiles (student_id TEXT PRIMARY KEY, access_hash TEXT NOT NULL UNIQUE, phone TEXT NOT NULL, stage TEXT NOT NULL, subject_key TEXT NOT NULL, target_score INTEGER NOT NULL, result_json TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS scene_handout_trials (student_id TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS sys_config_thresholds (config_key TEXT PRIMARY KEY, red_error_rate REAL NOT NULL DEFAULT 0.40, yellow_error_rate REAL NOT NULL DEFAULT 0.15, red_consecutive_wrong INTEGER NOT NULL DEFAULT 2, watermark_text TEXT NOT NULL DEFAULT '考点消灯｜自主提分规划与学习效果检测系统 · 原创教研', points_rules_json TEXT NOT NULL DEFAULT '{}', updated_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS student_profiles (student_id TEXT PRIMARY KEY, display_alias TEXT NOT NULL, access_role TEXT NOT NULL DEFAULT 'student', stage TEXT NOT NULL, grade_label TEXT NOT NULL, enrollment_category TEXT NOT NULL, sprint_sub_type TEXT, growth_sub_type TEXT, province TEXT NOT NULL, city TEXT, subject_track TEXT, art_formula_preset TEXT, art_culture_weight REAL, art_major_weight REAL, art_major_score REAL, art_major_max REAL DEFAULT 300, target_school_name TEXT, target_cutoff_score REAL, local_max_score REAL, baseline_score REAL, required_culture_target REAL, advance_span_weeks INTEGER DEFAULT 0, target_difficulty TEXT DEFAULT '中等', target_mastery_level TEXT DEFAULT '良好', study_rhythm TEXT NOT NULL DEFAULT 'part_time', custom_cycle_days INTEGER NOT NULL DEFAULT 7, available_hours_per_day REAL NOT NULL DEFAULT 2.5, service_mode TEXT NOT NULL DEFAULT 'self_study', eval_frequency TEXT DEFAULT 'biweekly', course_enabled INTEGER NOT NULL DEFAULT 0, points_balance INTEGER NOT NULL DEFAULT 100, invite_code TEXT UNIQUE, invited_by_code TEXT, cleared_red_count INTEGER NOT NULL DEFAULT 0, tasks_json TEXT NOT NULL DEFAULT '[]', admin_commentary TEXT DEFAULT '', workspace_state_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS manual_nodes (node_id TEXT PRIMARY KEY, stage TEXT NOT NULL, subject_key TEXT NOT NULL, subject_label TEXT NOT NULL, parent_id TEXT, node_level INTEGER NOT NULL, sort_order INTEGER NOT NULL DEFAULT 0, code TEXT, title TEXT NOT NULL, difficulty_tag TEXT DEFAULT '基础', default_planned_count INTEGER NOT NULL DEFAULT 5)`,
    `CREATE TABLE IF NOT EXISTS student_manual_progress (progress_id TEXT PRIMARY KEY, student_id TEXT NOT NULL, node_id TEXT NOT NULL, planned_count INTEGER NOT NULL DEFAULT 5, completed_count INTEGER NOT NULL DEFAULT 0, wrong_count INTEGER NOT NULL DEFAULT 0, explained_count INTEGER NOT NULL DEFAULT 0, is_passed INTEGER NOT NULL DEFAULT 0, consecutive_wrong INTEGER NOT NULL DEFAULT 0, error_rate REAL NOT NULL DEFAULT 0.0, light_status TEXT NOT NULL DEFAULT 'unstarted', last_diagnosed_at TEXT, updated_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE(student_id, node_id))`,
    `CREATE TABLE IF NOT EXISTS school_exam_scores (score_id TEXT PRIMARY KEY, student_id TEXT NOT NULL, exam_type TEXT NOT NULL, exam_name TEXT NOT NULL, exam_date TEXT NOT NULL, subject_key TEXT NOT NULL DEFAULT 'total', score_obtained REAL NOT NULL, max_score REAL NOT NULL, target_score REAL, rank_note TEXT DEFAULT '', entered_by_role TEXT NOT NULL DEFAULT 'parent', created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS planning_reports (report_id TEXT PRIMARY KEY, student_id TEXT NOT NULL, report_title TEXT NOT NULL DEFAULT '考点消灯 · 升学规划与过关诊断报告', radar_metrics_json TEXT NOT NULL, battle_summary_json TEXT NOT NULL, auto_commentary TEXT NOT NULL, admin_polished_commentary TEXT, seal_label TEXT NOT NULL DEFAULT '考点消灯系统专用章', signature_teacher TEXT NOT NULL DEFAULT '规划导师', created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS knowledge_base_docs (doc_id TEXT PRIMARY KEY, stage TEXT NOT NULL, subject_key TEXT NOT NULL, manual_node_id TEXT, kb_category TEXT NOT NULL, title TEXT NOT NULL, content_markdown TEXT NOT NULL, source_file_name TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS question_bank (q_id TEXT PRIMARY KEY, stage TEXT NOT NULL, subject_key TEXT NOT NULL, manual_node_id TEXT, difficulty TEXT NOT NULL, question_type TEXT NOT NULL, stem_text TEXT NOT NULL, options_json TEXT DEFAULT '[]', answer_text TEXT NOT NULL, analysis_text TEXT NOT NULL, diagram_svg TEXT DEFAULT '', image_url TEXT DEFAULT '', listening_audio_url TEXT DEFAULT '', listening_script TEXT DEFAULT '', paper_year TEXT DEFAULT '', paper_region TEXT DEFAULT '', en_study_json TEXT DEFAULT '', hist_study_json TEXT DEFAULT '', politics_study_json TEXT DEFAULT '', math_study_json TEXT DEFAULT '', text_hash TEXT NOT NULL, semantic_sig TEXT NOT NULL, is_variant INTEGER NOT NULL DEFAULT 0, variant_of_id TEXT, source_file_name TEXT DEFAULT '', review_status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS generated_exams (exam_id TEXT PRIMARY KEY, student_id TEXT, title TEXT NOT NULL, mode TEXT NOT NULL, prompt_text TEXT, stage TEXT NOT NULL, subject_key TEXT NOT NULL, grade_label TEXT DEFAULT '', total_score INTEGER NOT NULL DEFAULT 100, duration_minutes INTEGER NOT NULL DEFAULT 90, question_ids_json TEXT NOT NULL, exam_payload_json TEXT NOT NULL DEFAULT '{}', insufficient_warnings_json TEXT DEFAULT '[]', created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS points_ledger (ledger_id TEXT PRIMARY KEY, student_id TEXT NOT NULL, delta INTEGER NOT NULL, balance_after INTEGER NOT NULL, action_type TEXT NOT NULL, description TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS referral_records (ref_id TEXT PRIMARY KEY, inviter_student_id TEXT NOT NULL, invitee_student_id TEXT NOT NULL, invite_code TEXT NOT NULL, reward_points INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'registered', created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS withdrawal_requests (withdraw_id TEXT PRIMARY KEY, student_id TEXT NOT NULL, points_amount INTEGER NOT NULL, cash_yuan REAL NOT NULL, rules_accepted INTEGER NOT NULL DEFAULT 0, guardian_confirmed INTEGER NOT NULL DEFAULT 0, audit_status TEXT NOT NULL DEFAULT 'pending', admin_note TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), reviewed_at TEXT)`,
    `CREATE TABLE IF NOT EXISTS student_study_notes (id TEXT PRIMARY KEY, student_id TEXT NOT NULL, subject TEXT NOT NULL DEFAULT 'en', source_question_id TEXT DEFAULT '', note_type TEXT NOT NULL DEFAULT 'vocab_handout', title TEXT NOT NULL, content_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS art_student_profiles (profile_id TEXT PRIMARY KEY, student_id TEXT NOT NULL DEFAULT '', display_name TEXT NOT NULL, is_demo INTEGER NOT NULL DEFAULT 0, province TEXT NOT NULL DEFAULT '全国通用', subject_combo TEXT NOT NULL DEFAULT '政史地', baseline_total_score REAL NOT NULL DEFAULT 320, baseline_tier TEXT NOT NULL DEFAULT '300', subject_baselines_json TEXT NOT NULL DEFAULT '{}', target_total_score REAL NOT NULL DEFAULT 400, current_target_score REAL NOT NULL DEFAULT 400, projected_score_low REAL NOT NULL DEFAULT 320, projected_score_high REAL NOT NULL DEFAULT 350, study_mode TEXT NOT NULL DEFAULT 'full_time', start_date TEXT NOT NULL, end_date TEXT NOT NULL, total_planned_days INTEGER NOT NULL DEFAULT 100, extended_days INTEGER NOT NULL DEFAULT 0, selected_subjects_json TEXT NOT NULL DEFAULT '["cn","math","en","politics","hist","geo"]', days_per_week INTEGER NOT NULL DEFAULT 6, difficulty_mix_json TEXT NOT NULL DEFAULT '{}', progress_pct REAL NOT NULL DEFAULT 0.0, phase_mode TEXT NOT NULL DEFAULT 'curriculum_sprint', skipped_nodes_json TEXT NOT NULL DEFAULT '[]', plan_summary_json TEXT NOT NULL DEFAULT '{}', offline_lesson_total INTEGER NOT NULL DEFAULT 0, offline_lesson_hours_each REAL NOT NULL DEFAULT 2.0, net_study_hours_per_day REAL NOT NULL DEFAULT 10.5, monday_rest_enabled INTEGER NOT NULL DEFAULT 1, workload_budget_json TEXT NOT NULL DEFAULT '{}', node_mastery_json TEXT NOT NULL DEFAULT '{}', exam_strategy_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS art_daily_tasks (task_id TEXT PRIMARY KEY, profile_id TEXT NOT NULL, day_index INTEGER NOT NULL, task_date TEXT NOT NULL, task_kind TEXT NOT NULL DEFAULT 'study', subject_keys_json TEXT NOT NULL DEFAULT '[]', planned_nodes_json TEXT NOT NULL DEFAULT '[]', question_ids_json TEXT NOT NULL DEFAULT '[]', core_mother_q_ids_json TEXT NOT NULL DEFAULT '[]', printed_at TEXT, status TEXT NOT NULL DEFAULT 'pending', total_questions INTEGER NOT NULL DEFAULT 0, wrong_q_ids_json TEXT NOT NULL DEFAULT '[]', accuracy_rate REAL, red_light_triggered INTEGER NOT NULL DEFAULT 0, red_light_reason TEXT DEFAULT '', red_light_choice TEXT NOT NULL DEFAULT 'none', red_light_delta_days INTEGER NOT NULL DEFAULT 0, red_light_delta_score REAL NOT NULL DEFAULT 0, remedy_pack_json TEXT NOT NULL DEFAULT '{}', offline_lessons_json TEXT NOT NULL DEFAULT '[]', daily_schedule_json TEXT NOT NULL DEFAULT '[]', saturation_pct REAL NOT NULL DEFAULT 92.0, teacher_prep_status TEXT NOT NULL DEFAULT 'none', lectured_at TEXT, reclear_question_ids_json TEXT NOT NULL DEFAULT '[]', reclear_wrong_q_ids_json TEXT NOT NULL DEFAULT '[]', reclear_passed INTEGER NOT NULL DEFAULT 0, reclear_passed_at TEXT, graded_at TEXT, task_packet_json TEXT NOT NULL DEFAULT '{}', day_focus_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE(profile_id, day_index))`,
    `CREATE TABLE IF NOT EXISTS art_recitation_bank (item_id TEXT PRIMARY KEY, subject_key TEXT NOT NULL, category TEXT NOT NULL, title TEXT NOT NULL, prompt_text TEXT NOT NULL DEFAULT '', content_text TEXT NOT NULL, memory_tip TEXT NOT NULL DEFAULT '', difficulty_tier TEXT NOT NULL DEFAULT '基础', priority_weight INTEGER NOT NULL DEFAULT 50, manual_node_id TEXT DEFAULT '', source_q_id TEXT DEFAULT '', source_type TEXT NOT NULL DEFAULT 'extracted_d1', content_hash TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS recitation_items (item_id TEXT PRIMARY KEY, item_code TEXT NOT NULL UNIQUE, stage TEXT NOT NULL DEFAULT 'senior', subject_key TEXT NOT NULL, subject_label TEXT NOT NULL, module_key TEXT NOT NULL, module_title TEXT NOT NULL, title TEXT NOT NULL, prompt_text TEXT NOT NULL DEFAULT '', rich_text TEXT NOT NULL, full_text TEXT NOT NULL, blank_text TEXT NOT NULL, blank_answers_json TEXT NOT NULL DEFAULT '[]', textbook_ref TEXT NOT NULL DEFAULT '', memory_tip TEXT NOT NULL DEFAULT '', sort_order INTEGER NOT NULL DEFAULT 0, target_band TEXT NOT NULL DEFAULT 'art_420_480', edition_tag TEXT NOT NULL DEFAULT 'hubei_art_compendium_v1', updated_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS art_recitation_logs (log_id TEXT PRIMARY KEY, profile_id TEXT NOT NULL, subject_key TEXT NOT NULL, item_id TEXT DEFAULT '', track_type TEXT NOT NULL DEFAULT 'regular', title TEXT NOT NULL, content_text TEXT NOT NULL, source_q_id TEXT DEFAULT '', assigned_date TEXT NOT NULL, verify_due_date TEXT NOT NULL, verify_status TEXT NOT NULL DEFAULT 'pending', is_red_light INTEGER NOT NULL DEFAULT 0, rollover_count INTEGER NOT NULL DEFAULT 0, parent_log_id TEXT DEFAULT '', verified_at TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS art_mock_exams (mock_id TEXT PRIMARY KEY, profile_id TEXT NOT NULL, exam_mode TEXT NOT NULL DEFAULT 'stage_internal', exam_title TEXT NOT NULL, subject_scope TEXT NOT NULL DEFAULT 'all', scheduled_date TEXT NOT NULL, stage_number INTEGER NOT NULL DEFAULT 1, completed_nodes_snapshot_json TEXT NOT NULL DEFAULT '[]', questions_json TEXT NOT NULL DEFAULT '[]', grading_json TEXT NOT NULL DEFAULT '[]', total_score REAL DEFAULT 0, max_total_score REAL DEFAULT 750, subject_scores_json TEXT NOT NULL DEFAULT '{}', diagnostic_report_json TEXT NOT NULL DEFAULT '{}', predicted_score_low REAL, predicted_score_high REAL, status TEXT NOT NULL DEFAULT 'scheduled', graded_at TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS user_download_files (file_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, profile_name TEXT NOT NULL DEFAULT '', file_type TEXT NOT NULL, file_name TEXT NOT NULL, file_size INTEGER NOT NULL DEFAULT 0, r2_key TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS art_node_light_table (profile_id TEXT NOT NULL, node_id TEXT NOT NULL, subject_key TEXT NOT NULL, chapter_id TEXT NOT NULL DEFAULT '', chapter_title TEXT NOT NULL DEFAULT '', node_title TEXT NOT NULL DEFAULT '', difficulty_level TEXT NOT NULL DEFAULT 'basic', sort_order INTEGER NOT NULL DEFAULT 0, initial_grade TEXT NOT NULL DEFAULT 'B', initial_light TEXT NOT NULL DEFAULT 'yellow', current_light TEXT NOT NULL DEFAULT 'yellow', strategy_tag TEXT NOT NULL DEFAULT '强化抢分', planned_task_id TEXT NOT NULL DEFAULT '', planned_date TEXT NOT NULL DEFAULT '', planned_slot_label TEXT NOT NULL DEFAULT '', cleared_at TEXT NOT NULL DEFAULT '', variant_passed INTEGER NOT NULL DEFAULT 0, recitation_passed INTEGER NOT NULL DEFAULT 0, need_teacher INTEGER NOT NULL DEFAULT 0, teacher_help_tags_json TEXT NOT NULL DEFAULT '[]', need_teacher_at TEXT NOT NULL DEFAULT '', locked_gray INTEGER NOT NULL DEFAULT 0, red_since_at TEXT NOT NULL DEFAULT '', review_queue_status TEXT NOT NULL DEFAULT 'none', updated_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY (profile_id, node_id))`,
    `CREATE TABLE IF NOT EXISTS art_wrong_book (wrong_id TEXT PRIMARY KEY, profile_id TEXT NOT NULL, q_id TEXT NOT NULL, subject_key TEXT NOT NULL, manual_node_id TEXT NOT NULL DEFAULT '', node_title TEXT NOT NULL DEFAULT '', first_wrong_date TEXT NOT NULL, last_wrong_date TEXT NOT NULL, wrong_count INTEGER NOT NULL DEFAULT 1, pass_streak INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'stubborn', round1_orig_passed INTEGER NOT NULL DEFAULT 0, round1_variant_passed INTEGER NOT NULL DEFAULT 0, round1_passed_date TEXT NOT NULL DEFAULT '', next_retest_date TEXT NOT NULL DEFAULT '', variant_q_ids_json TEXT NOT NULL DEFAULT '[]', teacher_note TEXT NOT NULL DEFAULT '', history_json TEXT NOT NULL DEFAULT '[]', source_task_id TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE(profile_id, q_id))`,
    `CREATE TABLE IF NOT EXISTS teacher_help_requests (request_id TEXT PRIMARY KEY, student_id TEXT NOT NULL, profile_id TEXT NOT NULL DEFAULT '', student_name TEXT NOT NULL DEFAULT '学员', study_mode TEXT NOT NULL DEFAULT 'full_time', subject_key TEXT NOT NULL, node_id TEXT NOT NULL, node_title TEXT NOT NULL DEFAULT '', chapter_title TEXT NOT NULL DEFAULT '', wrong_q_ids_json TEXT NOT NULL DEFAULT '[]', reason_tags_json TEXT NOT NULL DEFAULT '[]', note_text TEXT NOT NULL DEFAULT '', need_teacher INTEGER NOT NULL DEFAULT 1, status TEXT NOT NULL DEFAULT 'pending', dispatch_id TEXT NOT NULL DEFAULT '', last_accuracy REAL, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE(student_id, node_id))`,
    `CREATE TABLE IF NOT EXISTS teacher_dispatch_handouts (dispatch_id TEXT PRIMARY KEY, subject_key TEXT NOT NULL, subject_label TEXT NOT NULL DEFAULT '', title TEXT NOT NULL, teacher_name TEXT NOT NULL DEFAULT '授课老师', node_ids_json TEXT NOT NULL DEFAULT '[]', student_ids_json TEXT NOT NULL DEFAULT '[]', handout_payload_json TEXT NOT NULL DEFAULT '{}', docx_file_id TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'dispatched', effective_delivery_count INTEGER NOT NULL DEFAULT 0, second_review_count INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS teacher_dispatch_acceptances (acceptance_id TEXT PRIMARY KEY, dispatch_id TEXT NOT NULL, student_id TEXT NOT NULL, student_name TEXT NOT NULL DEFAULT '学员', subject_key TEXT NOT NULL, results_json TEXT NOT NULL DEFAULT '[]', overall_accuracy REAL NOT NULL DEFAULT 0, delivery_status TEXT NOT NULL DEFAULT 'second_review', mode TEXT NOT NULL DEFAULT 'handwriting', submitted_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS rumination_daily_logs (rumination_id TEXT PRIMARY KEY, student_id TEXT NOT NULL, rumination_date TEXT NOT NULL, wrong_q_total INTEGER NOT NULL DEFAULT 0, wrong_q_passed INTEGER NOT NULL DEFAULT 0, recit_total INTEGER NOT NULL DEFAULT 0, recit_passed INTEGER NOT NULL DEFAULT 0, unlocked INTEGER NOT NULL DEFAULT 0, payload_json TEXT NOT NULL DEFAULT '{}', unlocked_at TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE(student_id, rumination_date))`,
    `CREATE TABLE IF NOT EXISTS member_activation_codes (code TEXT PRIMARY KEY, plan_level TEXT NOT NULL DEFAULT 'member', duration_days INTEGER NOT NULL DEFAULT 90, batch_note TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'unused', redeemed_by_student_id TEXT NOT NULL DEFAULT '', redeemed_by_alias TEXT NOT NULL DEFAULT '', redeemed_at TEXT NOT NULL DEFAULT '', created_by TEXT NOT NULL DEFAULT 'admin', created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS member_activation_scene_presets (code TEXT PRIMARY KEY REFERENCES member_activation_codes(code) ON DELETE CASCADE, user_scene TEXT NOT NULL, subject_keys_json TEXT NOT NULL DEFAULT '[]')`,
    `CREATE TABLE IF NOT EXISTS battle_reports (report_id TEXT PRIMARY KEY, student_id TEXT NOT NULL, student_alias TEXT NOT NULL DEFAULT '学员', subject_key TEXT NOT NULL DEFAULT 'all', subject_label TEXT NOT NULL DEFAULT '全科', report_payload_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT (datetime('now')))`
  ];
  await db.batch(stmts.map(sql => db.prepare(sql)));
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_study_notes_stu ON student_study_notes(student_id, subject, created_at DESC)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_art_profiles_student ON art_student_profiles(student_id, is_demo, created_at DESC)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_art_daily_profile_date ON art_daily_tasks(profile_id, task_date)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_art_recit_subj_cat ON art_recitation_bank(subject_key, category, priority_weight DESC)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_art_recit_node ON art_recitation_bank(manual_node_id)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_art_recit_log_due ON art_recitation_logs(profile_id, verify_due_date, verify_status)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_art_recit_log_assigned ON art_recitation_logs(profile_id, assigned_date, track_type)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_art_mock_profile ON art_mock_exams(profile_id, scheduled_date DESC)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_user_downloads_owner ON user_download_files(user_id, created_at DESC)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_art_light_prof_subj ON art_node_light_table(profile_id, subject_key, sort_order)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_art_light_prof_light ON art_node_light_table(profile_id, current_light, planned_date)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_art_wrong_prof_status ON art_wrong_book(profile_id, status, subject_key)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_art_wrong_prof_node ON art_wrong_book(profile_id, manual_node_id, status)").run().catch(() => {});
  await db.prepare("ALTER TABLE question_bank ADD COLUMN source_file_name TEXT DEFAULT ''").run().catch(() => {});
  await db.prepare("ALTER TABLE question_bank ADD COLUMN image_url TEXT DEFAULT ''").run().catch(() => {});
  await db.prepare("ALTER TABLE question_bank ADD COLUMN listening_audio_url TEXT DEFAULT ''").run().catch(() => {});
  await db.prepare("ALTER TABLE question_bank ADD COLUMN listening_script TEXT DEFAULT ''").run().catch(() => {});
  await db.prepare("ALTER TABLE question_bank ADD COLUMN paper_year TEXT DEFAULT ''").run().catch(() => {});
  await db.prepare("ALTER TABLE question_bank ADD COLUMN paper_region TEXT DEFAULT ''").run().catch(() => {});
  await db.prepare("ALTER TABLE question_bank ADD COLUMN en_study_json TEXT DEFAULT ''").run().catch(() => {});
  await db.prepare("ALTER TABLE question_bank ADD COLUMN cn_study_json TEXT DEFAULT ''").run().catch(() => {});
  await db.prepare("ALTER TABLE question_bank ADD COLUMN junior_study_json TEXT DEFAULT ''").run().catch(() => {});
  await db.prepare("ALTER TABLE question_bank ADD COLUMN hist_study_json TEXT DEFAULT ''").run().catch(() => {});
  await db.prepare("ALTER TABLE question_bank ADD COLUMN politics_study_json TEXT DEFAULT ''").run().catch(() => {});
  await db.prepare("ALTER TABLE question_bank ADD COLUMN math_study_json TEXT DEFAULT ''").run().catch(() => {});
  await db.prepare("ALTER TABLE art_student_profiles ADD COLUMN offline_lesson_total INTEGER NOT NULL DEFAULT 0").run().catch(() => {});
  await db.prepare("ALTER TABLE art_student_profiles ADD COLUMN offline_lesson_hours_each REAL NOT NULL DEFAULT 2.0").run().catch(() => {});
  await db.prepare("ALTER TABLE art_student_profiles ADD COLUMN net_study_hours_per_day REAL NOT NULL DEFAULT 10.5").run().catch(() => {});
  await db.prepare("ALTER TABLE art_student_profiles ADD COLUMN monday_rest_enabled INTEGER NOT NULL DEFAULT 1").run().catch(() => {});
  await db.prepare("ALTER TABLE art_daily_tasks ADD COLUMN day_focus_json TEXT NOT NULL DEFAULT '{}'").run().catch(() => {});
  await db.prepare("ALTER TABLE art_student_profiles ADD COLUMN workload_budget_json TEXT NOT NULL DEFAULT '{}'").run().catch(() => {});
  await db.prepare("ALTER TABLE art_student_profiles ADD COLUMN node_mastery_json TEXT NOT NULL DEFAULT '{}'").run().catch(() => {});
  await db.prepare("ALTER TABLE art_student_profiles ADD COLUMN exam_strategy_json TEXT NOT NULL DEFAULT '{}'").run().catch(() => {});
  await db.prepare("ALTER TABLE art_daily_tasks ADD COLUMN offline_lessons_json TEXT NOT NULL DEFAULT '[]'").run().catch(() => {});
  await db.prepare("ALTER TABLE art_daily_tasks ADD COLUMN daily_schedule_json TEXT NOT NULL DEFAULT '[]'").run().catch(() => {});
  await db.prepare("ALTER TABLE art_daily_tasks ADD COLUMN saturation_pct REAL NOT NULL DEFAULT 92.0").run().catch(() => {});
  await db.prepare("ALTER TABLE art_daily_tasks ADD COLUMN teacher_prep_status TEXT NOT NULL DEFAULT 'none'").run().catch(() => {});
  await db.prepare("ALTER TABLE art_daily_tasks ADD COLUMN lectured_at TEXT").run().catch(() => {});
  await db.prepare("ALTER TABLE art_daily_tasks ADD COLUMN reclear_question_ids_json TEXT NOT NULL DEFAULT '[]'").run().catch(() => {});
  await db.prepare("ALTER TABLE art_daily_tasks ADD COLUMN reclear_wrong_q_ids_json TEXT NOT NULL DEFAULT '[]'").run().catch(() => {});
  await db.prepare("ALTER TABLE art_daily_tasks ADD COLUMN reclear_passed INTEGER NOT NULL DEFAULT 0").run().catch(() => {});
  await db.prepare("ALTER TABLE art_daily_tasks ADD COLUMN reclear_passed_at TEXT").run().catch(() => {});
  await db.prepare("ALTER TABLE art_daily_tasks ADD COLUMN task_packet_json TEXT NOT NULL DEFAULT '{}'").run().catch(() => {});
  await db.prepare("ALTER TABLE student_profiles ADD COLUMN member_level TEXT NOT NULL DEFAULT 'guest'").run().catch(() => {});
  await db.prepare("ALTER TABLE student_profiles ADD COLUMN expire_at TEXT NOT NULL DEFAULT ''").run().catch(() => {});
  await db.prepare("ALTER TABLE student_profiles ADD COLUMN target_score_tier INTEGER NOT NULL DEFAULT 400").run().catch(() => {});
  await db.prepare("ALTER TABLE student_profiles ADD COLUMN last_rumination_date TEXT NOT NULL DEFAULT ''").run().catch(() => {});
  await db.prepare("ALTER TABLE art_node_light_table ADD COLUMN need_teacher INTEGER NOT NULL DEFAULT 0").run().catch(() => {});
  await db.prepare("ALTER TABLE art_node_light_table ADD COLUMN teacher_note TEXT").run().catch(() => {});
  await db.prepare("ALTER TABLE art_wrong_book ADD COLUMN need_teacher INTEGER NOT NULL DEFAULT 0").run().catch(() => {});
  await db.prepare("ALTER TABLE student_manual_progress ADD COLUMN need_teacher INTEGER NOT NULL DEFAULT 0").run().catch(() => {});
  await db.prepare("ALTER TABLE student_manual_progress ADD COLUMN teacher_note TEXT").run().catch(() => {});
  await db.prepare("ALTER TABLE art_node_light_table ADD COLUMN teacher_help_tags_json TEXT NOT NULL DEFAULT '[]'").run().catch(() => {});
  await db.prepare("ALTER TABLE art_node_light_table ADD COLUMN need_teacher_at TEXT NOT NULL DEFAULT ''").run().catch(() => {});
  await db.prepare("ALTER TABLE art_node_light_table ADD COLUMN locked_gray INTEGER NOT NULL DEFAULT 0").run().catch(() => {});
  await db.prepare("ALTER TABLE art_node_light_table ADD COLUMN red_since_at TEXT NOT NULL DEFAULT ''").run().catch(() => {});
  await db.prepare("ALTER TABLE art_node_light_table ADD COLUMN review_queue_status TEXT NOT NULL DEFAULT 'none'").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_help_req_subject_need ON teacher_help_requests(subject_key, need_teacher, status, updated_at DESC)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_help_req_student ON teacher_help_requests(student_id, need_teacher, updated_at DESC)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_dispatch_subject_created ON teacher_dispatch_handouts(subject_key, created_at DESC)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_acceptance_dispatch_stu ON teacher_dispatch_acceptances(dispatch_id, student_id, submitted_at DESC)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_rumination_stu_date ON rumination_daily_logs(student_id, rumination_date DESC)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_member_codes_status ON member_activation_codes(status, created_at DESC)").run().catch(() => {});
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_battle_reports_stu ON battle_reports(student_id, created_at DESC)").run().catch(() => {});
  await db.prepare(`CREATE TABLE IF NOT EXISTS user_en_radiation_pool (
    student_id TEXT NOT NULL,
    word TEXT NOT NULL,
    topic_label TEXT DEFAULT '',
    meaning TEXT DEFAULT '',
    collocation TEXT DEFAULT '',
    source_qid TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (student_id, word)
  )`).run().catch(() => {});
  await ensureAiTables(db);
  await ensureAiUserGuardrailTables(db);
  initializedD1Dbs.add(db);
}

function makeInviteCode(studentId) {
  let hash = 0;
  const s = String(studentId || Date.now());
  for (let i = 0; i < s.length; i++) hash = ((hash << 5) - hash + s.charCodeAt(i)) >>> 0;
  return 'MXU' + hash.toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
}

async function ensureStudentRowForWallet(db, studentId, fallbackAlias = '新学员') {
  await ensureD1Tables(db);
  const sid = String(studentId || 'stu_default').trim().slice(0, 64);
  let row = await db.prepare('SELECT * FROM student_profiles WHERE student_id = ?').bind(sid).first();
  if (!row) {
    const code = makeInviteCode(sid);
    await db.prepare(
      `INSERT INTO student_profiles (
        student_id, display_alias, access_role, stage, grade_label, enrollment_category,
        province, city, points_balance, invite_code
      ) VALUES (?, ?, 'student', 'junior', '九年级（初三冲刺）', 'graduation_sprint', '湖北省', '武汉市', 100, ?)`
    ).bind(sid, fallbackAlias, code).run();
    row = await db.prepare('SELECT * FROM student_profiles WHERE student_id = ?').bind(sid).first();
  } else if (!row.invite_code) {
    const code = makeInviteCode(sid);
    await db.prepare('UPDATE student_profiles SET invite_code = ? WHERE student_id = ?').bind(code, sid).run();
    row.invite_code = code;
  }
  return row;
}

async function adjustStudentPoints(db, studentId, delta, actionType, description) {
  const row = await ensureStudentRowForWallet(db, studentId);
  const curBal = Number(row.points_balance ?? 100);
  const nextBal = curBal + Number(delta);
  if (nextBal < 0) {
    throw Object.assign(new Error(`积分余额不足（当前 ${curBal} 积分，本次需 ${Math.abs(delta)} 积分）`), { status: 400 });
  }
  await db.prepare(`UPDATE student_profiles SET points_balance = ?, updated_at = datetime('now') WHERE student_id = ?`)
    .bind(nextBal, studentId).run();
  const ledgerId = `lg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  await db.prepare(
    `INSERT INTO points_ledger (ledger_id, student_id, delta, balance_after, action_type, description)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).bind(ledgerId, studentId, Number(delta), nextBal, actionType, description).run();
  return { balanceAfter: nextBal, ledgerId };
}

async function loadApprovedD1Questions(db, stage, subjectKey, selection = {}) {
  if (!db) return [];
  try {
    const where = ["subject_key = ?", "review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')"];
    if (selection.trainingOnly === true) where.push(TRAINING_QUESTION_SQL);
    if (subjectKey === 'en') {
      where.push("question_type NOT LIKE '%听力%'");
      where.push("(manual_node_id IS NULL OR manual_node_id NOT LIKE 'senior_en_c26%')");
    }
    if (stage === 'senior' && subjectKey === 'politics') {
      where.push("review_status = 'approved'");
    }
    const args = [subjectKey];
    if (selection.trainingOnly === true || !allowsCrossStagePool(stage, subjectKey)) {
      where.push('stage = ?');
      args.push(stage);
    }
    const questionIds = Array.isArray(selection.selectedQuestionIds) ? selection.selectedQuestionIds : [];
    const nodeIds = Array.isArray(selection.selectedNodeIds) ? selection.selectedNodeIds : [];
    const order = [];
    if (questionIds.length) {
      const matches = 'q_id IN (SELECT value FROM json_each(?))';
      if (selection.exactSelectedOnly) where.push(matches);
      else order.push(matches + ' DESC');
      args.push(JSON.stringify(questionIds));
    }
    if (nodeIds.length && !selection.exactSelectedOnly) {
      order.push('manual_node_id IN (SELECT value FROM json_each(?)) DESC');
      args.push(JSON.stringify(nodeIds));
    }
    order.push('created_at DESC', 'rowid DESC');
    const sql = `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json,
      answer_text, analysis_text, diagram_svg, COALESCE(image_url, '') AS image_url, COALESCE(en_study_json, '') AS en_study_json,
      COALESCE(hist_study_json, '') AS hist_study_json, COALESCE(politics_study_json, '') AS politics_study_json,
      COALESCE(math_study_json, '') AS math_study_json, review_status FROM question_bank q
      WHERE ${where.join(' AND ')} ORDER BY ${order.join(', ')} LIMIT ?`;
    const res = await db.prepare(sql).bind(...args, Math.max(300, questionIds.length)).all();
    return res?.results || [];
  } catch (_) {
    return [];
  }
}

async function saveGeneratedExamToD1(db, exam, insufficientWarnings = [], studentId = '') {
  if (!db || !exam?.examId) return;
  try {
    await ensureD1Tables(db);
    await db.prepare(
      `INSERT INTO generated_exams (
        exam_id, student_id, title, mode, prompt_text, stage, subject_key,
        grade_label, total_score, duration_minutes, question_ids_json,
        exam_payload_json, insufficient_warnings_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(exam_id) DO UPDATE SET
        title = excluded.title,
        total_score = excluded.total_score,
        question_ids_json = excluded.question_ids_json,
        exam_payload_json = excluded.exam_payload_json,
        insufficient_warnings_json = excluded.insufficient_warnings_json`
    ).bind(
      exam.examId,
      studentId || null,
      exam.title || '未命名试卷',
      exam.mode || 'manual',
      exam.promptText || '',
      exam.stage || 'senior',
      exam.subjectKey || 'math',
      exam.gradeLabel || '',
      Number(exam.totalScore) || 100,
      Number(exam.durationMinutes) || 90,
      JSON.stringify((exam.questions || []).map(q => q.qId)),
      JSON.stringify(exam),
      JSON.stringify(insufficientWarnings || [])
    ).run();
  } catch (_) { /* do not block exam generation if optional D1 write hiccups */ }
}

const MODEL = '@cf/mistralai/mistral-small-3.1-24b-instruct';
const TEXT_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const MAX_BODY = 3 * 1024 * 1024;
const MAX_SMALL_JSON = 512 * 1024;
const MAX_IMAGE = 2 * 1024 * 1024;

const SUBJECTS = ['cn', 'math', 'en', 'phys', 'physics', 'chem', 'politics', 'bio', 'hist', 'geo', 'unknown'];
const QTYPES = ['选择', '填空', '作图', '证明', '计算', '实验', '阅读', '写作', '压轴', '综合', '其他'];
const DIFFS = ['基础', '中档', '压轴', '待确认'];
const LOCAL_DEV_PREVIEW_CODE = 'MXU-LOCAL-DEV';

const WORKER_READ_CACHE_TTL_MS = 15_000;
const WORKER_READ_CACHE_MAX = 200;
const workerReadCaches = new WeakMap();

function getWorkerReadCache(db) {
  let state = workerReadCaches.get(db);
  if (!state) {
    state = { items: new Map(), inflight: new Map() };
    workerReadCaches.set(db, state);
  }
  return state;
}

function invalidateWorkerReadCache(db) {
  if (!db) return;
  workerReadCaches.delete(db);
  invalidateQbankCache(db);
}

function isTransientD1Error(error) {
  if (!error || error.status) return false;
  return /overloaded|7429|429|SQLITE_BUSY|D1_ERROR.*(?:reset|connection|timeout|busy|unavailable|network)|exceeded.*(?:cpu|time|limit)/i
    .test(String(error.message || ''));
}

async function withD1Retry(fn, { attempts = 3 } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= attempts || !isTransientD1Error(error)) throw error;
      const backoffMs = 60 * attempt + Math.floor(Math.random() * 40);
      await new Promise(resolve => setTimeout(resolve, backoffMs));
    }
  }
}

function shouldUseIsolateTtlCache(env) {
  return Boolean(env?.ENABLE_READ_CACHE === 'true' || (typeof caches !== 'undefined' && caches?.default));
}

async function cachedDbRead(db, key, loader, { ttlMs = WORKER_READ_CACHE_TTL_MS, useTtl = false } = {}) {
  const cache = getWorkerReadCache(db);
  if (useTtl) {
    const now = Date.now();
    const hit = cache.items.get(key);
    if (hit && hit.expiresAt > now) return hit.payload;
    if (hit) cache.items.delete(key);
  }
  if (cache.inflight.has(key)) return cache.inflight.get(key);
  const promise = Promise.resolve()
    .then(() => withD1Retry(loader))
    .then(payload => {
      if (useTtl) {
        if (cache.items.size >= WORKER_READ_CACHE_MAX) cache.items.delete(cache.items.keys().next().value);
        cache.items.set(key, { payload, expiresAt: Date.now() + ttlMs });
      }
      return payload;
    })
    .finally(() => {
      cache.inflight.delete(key);
    });
  cache.inflight.set(key, promise);
  return promise;
}

async function readWithOptionalEdgeCache(request, ctx, { edgeKey, useEdgeCache, load }) {
  const edgeCache = useEdgeCache && typeof caches !== 'undefined' ? caches?.default : null;
  const cacheReq = edgeCache && edgeKey ? new Request(edgeKey, { method: 'GET' }) : null;
  if (cacheReq) {
    try {
      const matched = await edgeCache.match(cacheReq);
      if (matched) return reply(await matched.json());
    } catch (_) { /* Edge Cache miss or unavailable; fall through to D1 */ }
  }
  const payload = await load();
  if (cacheReq && payload?.ok) {
    const cacheRes = new Response(JSON.stringify(payload), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=0, s-maxage=30'
      }
    });
    const put = edgeCache.put(cacheReq, cacheRes).catch(() => {});
    if (typeof ctx?.waitUntil === 'function') ctx.waitUntil(put);
    else await put;
  }
  return reply(payload);
}

function reply(data, status = 200, extra = {}) {
  if (status>=400 && /(?:D1_ERROR|SQLITE_|no such (?:column|table)|constraint failed|near ".*": syntax|database is locked|SQL logic error|at (?:async )?\w+ \(|SELECT .+ FROM |INSERT INTO )/i.test([data?.message,data?.error].join(' '))) {
    data={error:'service_unavailable',message:'服务暂时无法读取数据，请保留当前条件并重试。'};
    status=503;
  }
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extra
    }
  });
}

function replyDocx({ bytes, fileName }, fallbackName = 'handout.docx') {
  const safeName = String(fileName || fallbackName);
  const asciiName = safeName.replace(/[^\x20-\x7E]|["\\]/g, '_') || fallbackName;
  return new Response(bytes, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`,
      'Content-Length': String(bytes.byteLength),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

function insertDownload(db, { fileId, userId, profileName, fileType, fileName, fileSize, r2Key, membershipScope }) {
  const columns = membershipScope ? ', membership_band, membership_subject' : '';
  const slots = membershipScope ? ', ?, ?' : '';
  return db.prepare(`INSERT INTO user_download_files
    (file_id, user_id, profile_name, file_type, file_name, file_size, r2_key${columns})
    VALUES (?, ?, ?, ?, ?, ?, ?${slots})`).bind(fileId, userId, profileName, fileType, fileName,
    fileSize, r2Key, ...(membershipScope ? [membershipScope.band, membershipScope.subject] : []));
}

async function archiveSceneDocx(env, { studentId, studentAlias, docx, fileType = 'scene_handout', membershipScope }) {
  if (!env.DOWNLOADS_BUCKET) return;
  const fileId = `dl_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const protectedFile = fileType === ART_LESSON1_KICKOFF_TYPE;
  const r2Key = protectedFile ? privateStudentFileKey(fileId) : `downloads/${studentId}/${fileId}.docx`;
  if (protectedFile) await putPrivateStudentFile(env, r2Key, docx.bytes);
  else await env.DOWNLOADS_BUCKET.put(r2Key, docx.bytes, {
    httpMetadata: { contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }
  });
  try {
    const download = insertDownload(env.DB, { fileId, userId: studentId, profileName: studentAlias || '', fileType,
      fileName: docx.fileName, fileSize: docx.bytes.byteLength, r2Key, membershipScope });
    await download.run();
  } catch (err) {
    await env.DOWNLOADS_BUCKET.delete(r2Key).catch(() => {});
    throw err;
  }
}

function isLocalhost(url) {
  return url.hostname === 'localhost' || url.hostname === '127.0.0.1';
}

function sameOrigin(request, url) {
  const origin = request.headers.get('Origin') || '';
  if (!origin) return true; // 同源无 Origin 头或命令行单测允许，浏览器跨域 POST 会带 Origin
  return origin === url.origin;
}

function hasConfiguredAccessCode(env) {
  return env.RBAC_STRICT_ACCOUNTS === 'true' || Boolean(env.STUDENT_ACCESS_CODE || env.ADMIN_ACCESS_CODE || env.MRXU_ADMIN_CODE || env.PAPER_ACCESS_CODE);
}

function hasAnyAiBackend(env) {
  return Boolean(env.OPENAI_API_KEY) || Boolean(env.AI);
}

function enabled(env) {
  return env.PAPER_AI_ENABLED === 'true' && hasConfiguredAccessCode(env)
    && hasAnyAiBackend(env) && !!env.PAPER_RATE_LIMITER;
}

function canaryEnabled(request, env) {
  return env.PAPER_AI_ENABLED === 'false' && env.PAPER_CANARY_ENABLED === 'true'
    && request.headers.get('X-Paper-Canary') === env.PAPER_CANARY_CODE
    && !!env.PAPER_CANARY_CODE && hasConfiguredAccessCode(env)
    && hasAnyAiBackend(env) && !!env.PAPER_RATE_LIMITER;
}

function replyAiServiceError(err, fallbackCode = 'ai_failed', fallbackMsg = 'AI 服务暂不可用，请稍后重试。') {
  if (err instanceof AiServiceError) {
    return reply({
      error: err.code,
      message: err.userMessage,
      taskPreserved: Boolean(err.taskPreserved),
      taskId: err.taskId || null,
      retryable: Boolean(err.retryable)
    }, err.httpStatus || 503);
  }
  const msg = String(err?.message || '');
  const isQuota = /4006|quota|neurons|limit/i.test(msg);
  return reply({
    error: isQuota ? 'ai_quota_exceeded' : fallbackCode,
    message: isQuota
      ? 'AI 服务额度暂已用尽，任务已保留，请稍后再试。'
      : fallbackMsg
  }, isQuota ? 429 : 502);
}

async function constantTimeEqual(aStr, bStr) {
  if (!aStr || !bStr || aStr.length > 128) return false;
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([aStr, bStr].map(s => crypto.subtle.digest('SHA-256', enc.encode(s))));
  const av = new Uint8Array(a);
  const bv = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < av.length; i++) diff |= av[i] ^ bv[i];
  return diff === 0;
}

async function verifyStudentAdminCode(request, env) {
  const supplied = request.headers.get('X-Paper-Access-Code') || '';
  for (const secret of [env.ADMIN_ACCESS_CODE, env.MRXU_ADMIN_CODE]) {
    if (secret && await constantTimeEqual(supplied, String(secret))) return true;
  }
  return false;
}

const requestRbacIdentities = new WeakMap();
const requestSessionIdentities = new WeakMap();

async function withStudentMembership(db, identity) {
  if (!identity?.sessionAccount || identity.role !== 'student') return identity;
  const membershipAccess = await getMembershipAccess(db, identity);
  return { ...identity, membershipAccess,
    legacyMembershipStatus: identity.membershipStatus, legacyMembershipExpiresAt: identity.membershipExpiresAt,
    membershipStatus: membershipAccess.premium ? 'active' : identity.membershipStatus,
    membershipExpiresAt: membershipAccess.subscription?.expiresAt || identity.membershipExpiresAt };
}

function memberAccess(db, identity) {
  return identity?.membershipAccess ?? getMembershipAccess(db, identity);
}

function trialAccountId(identity) {
  return identity?.sessionAccount && identity.role === 'student' ? identity.accountId : undefined;
}

function canUseContentTrial(identity, access) {
  return !identity || identity.trial || (identity.role === 'student' && access.selfRegistered &&
    !access.premium && identity.membershipStatus !== 'archived');
}

function canClaimContentTrial(identity, access) {
  return !access.premium && (!identity || identity.trial ||
    (identity.role === 'student' && identity.membershipStatus !== 'archived'));
}

function contentTrialFor(request, env, identity, module, { studentId, accountId } = {}) {
  let allowance;
  return {
    async check({ stage, subjectKey, module: contentModule = module, itemId, verifyEntitlement = false, peekOnly = false }) {
      const access = verifyEntitlement ? (studentId ? await getMembershipAccess(env.DB, identity, { studentId })
        : await memberAccess(env.DB, identity)) : null;
      const paid = Boolean(access && membershipAllows(access, stage, subjectKey));
      const result = await checkTrialAllowance(request, env, { stage, subjectKey, module: contentModule, itemId, peekOnly,
        accountId: accountId || trialAccountId(identity),
        studentId: identity?.selfRegistered && !identity.sessionAccount ? identity.studentId : undefined,
        paid });
      if (result.response) throw Object.assign(new Error('Trial access denied'), { trialResponse: result.response });
      if (!peekOnly) allowance = result;
      return { ...result, paid };
    },
    wrap(response) {
      return allowance ? withTrialAllowance(response, allowance) : response;
    }
  };
}

function isScopedMembership(access) {
  return access.premium && access.unrestricted === false;
}

function artFoundationMembership(access, stage, subject) {
  if (!isScopedMembership(access) || stage !== 'art_culture') return false;
  const grants = access.subscriptions.filter(grant => ['art', 'all'].includes(grant.allowedBand) &&
    (!subject || grant.allowedSubject == null || grant.allowedSubject === subject));
  return grants.length > 0 && grants.every(grant => grant.scopeType === 'single_subject');
}

function memberStage(identity, stage) {
  if (stage === 'art' || (identity?.gradeBand === 'art' && stage === 'senior')) return 'art_culture';
  return stage;
}

function knowledgeContentStageFor(url, identity, viewer, access) {
  if (url?.hostname === 'art.mrxu.uk' || url?.searchParams?.get('trialStage') === 'art') return 'art';
  if (identity?.gradeBand === 'art' || viewer?.account?.stage === 'art_culture' || viewer?.account?.learnerCategory === 'art_full') return 'art';
  if (access?.subscriptions?.length && access.subscriptions.every(grant => grant.allowedBand === 'art')) return 'art';
  return undefined;
}

function planningSubjects(account, access, stage) {
  if (access.selfRegistered === false && access.unrestricted) return null;
  if (isScopedMembership(access)) {
    const paid = membershipSubjectKeys(access, stage);
    if (paid !== null) return paid;
  }
  const enrolled = account?.enrolledSubjectKeys || account?.enrolledSubjects;
  return enrolled?.length ? enrolled
    : account?.sceneMode === 'weekend_burst' && account.subjectKeys?.length ? account.subjectKeys : null;
}

function membershipScene(account, access) {
  return isScopedMembership(access) && account?.sceneMode === 'weekend_burst'
    ? { ...account, sceneMode: 'online_member' } : account;
}

async function membershipNode(db, id) {
  return findManualNodeById(id) || (id ? await db.prepare(
    'SELECT stage, subject_key AS subjectKey FROM manual_nodes WHERE node_id=?'
  ).bind(id).first() : null);
}

function checkMembershipScope(access, stage, subject, options) {
  if (!isScopedMembership(access) || membershipAllows(access, stage, subject, options)) return;
  const label = membershipGrantLabels(access.subscriptions).join('、');
  throw Object.assign(new Error(label ? `当前为【${label}】权益，如需学习本学科请增购单科爆破卡或升级全科卡。`
    : '如需学习本学科请增购单科爆破卡或升级全科卡。'), { status: 403, code: 'membership_subject_required' });
}

async function resolveAccessIdentity(request, env, url) {
  const session = cookieSession(request, env.DB);
  if (session !== undefined) {
    if (!requestSessionIdentities.has(request)) {
      requestSessionIdentities.set(request, Promise.resolve(session).then(identity => withStudentMembership(env.DB, identity)));
    }
    return requestSessionIdentities.get(request);
  }
  const supplied = request.headers.get('X-Paper-Access-Code') || '';
  if (!supplied) return null;
  if (isRegisteredStudentToken(supplied)) {
    if (!requestRbacIdentities.has(request)) requestRbacIdentities.set(request, resolveRegisteredStudent(env.DB, supplied));
    return requestRbacIdentities.get(request);
  }
  if (isRbacAccessCode(supplied)) {
    if (!requestRbacIdentities.has(request)) {
      requestRbacIdentities.set(request, resolveRbacAccount(env.DB, supplied).then(async identity => {
        if (!identity || env.RBAC_STRICT_ACCOUNTS !== 'true') return identity;
        const migrated = await env.DB.prepare('SELECT 1 FROM users WHERE id=?').bind(identity.accountId).first().catch(error => {
          if (/no such column: id/i.test(error.message)) return null;
          throw error;
        });
        return migrated ? null : identity;
      }));
    }
    return requestRbacIdentities.get(request);
  }
  const strictAccounts = env.RBAC_STRICT_ACCOUNTS === 'true';
  const adminExpected = env.ADMIN_ACCESS_CODE || env.MRXU_ADMIN_CODE;
  const studentExpected = String(env.STUDENT_ACCESS_CODE || env.PAPER_ACCESS_CODE || '');
  if (adminExpected && await verifyStudentAdminCode(request, env)) {
    return { role: 'admin', studentId: 'admin' };
  }
  if (studentExpected && (await constantTimeEqual(supplied, studentExpected))) {
    if (strictAccounts && env.DB && await legacyStudentHasNamedAccount(env.DB, 'stu_v2_local')) return null;
    return { role: 'student', studentId: 'stu_v2_local', shared: !strictAccounts };
  }
  if (!strictAccounts && !adminExpected && !studentExpected && url && isLocalhost(url)) {
    if (await constantTimeEqual(supplied, LOCAL_DEV_PREVIEW_CODE)) {
      return { role: 'admin', studentId: 'admin' };
    }
  }
  if (env?.DB) {
    const managed = await resolveManagedLegacyStudent(env.DB, supplied);
    if (managed) return managed;
    const memberAuth = await verifyMemberCodeAccess(env.DB, supplied).catch(() => null);
    if (memberAuth?.role) {
      if (strictAccounts && await legacyStudentHasNamedAccount(env.DB, memberAuth.studentId)) return null;
      if (!await memberAccessCodeIsCurrent(env.DB, memberAuth.studentId)) return null;
      return memberAuth;
    }
    const trialStudentId = await resolveGuestToken(env.DB, supplied).catch(() => null);
    if (trialStudentId && (!strictAccounts || !await legacyStudentHasNamedAccount(env.DB, trialStudentId))) {
      return { role: 'student', studentId: trialStudentId, trial: true };
    }
  }
  return null;
}

async function resolveAccessRole(request, env, url) {
  return (await resolveAccessIdentity(request, env, url))?.role || null;
}

async function getSessionAccount(env, identity) {
  if (!identity) return { verified: false };
  if (!identity.membershipAccess) identity = await withStudentMembership(env.DB, identity);
  const { role, accountId, loginName, displayName, studentId } = identity;
  const session = { verified: true, role, accessRole: role, accountId: accountId || studentId,
    canSwitchAdmin: role === 'admin', loginName: loginName || '', displayName: displayName || '',
    trial: Boolean(identity.trial), ...(identity.sessionAccount ? {
      membershipStatus: identity.membershipStatus, membershipExpiresAt: identity.membershipExpiresAt,
      gradeBand: identity.gradeBand, redirectTo: '/' + role, sessionAccount: true
    } : {}) };
  if (role === 'market') return {...session, redirectTo:'/content-library'};
  if (role === 'teacher' || role === 'parent') return { ...session, studentId };
  if (env.DB && !identity.sessionAccount) await ensureD1Tables(env.DB);
  const account = await loadSceneAccount(env.DB, studentId);
  const membership = await memberAccess(env.DB, identity);
  const stage = memberStage(identity, identity.gradeBand || account.lockedStage || account.stage || 'senior');
  return { ...account, ...session, ...membership, scopedMembership: isScopedMembership(membership),
    enrolledSubjects: role === 'student' ? planningSubjects(account, membership, stage) : null };
}

const KNOWLEDGE_READ_ROUTES = new Map([
  ['/api/v1/knowledge/catalog', getKnowledgeCatalog],
  ['/api/v1/knowledge/list', listKnowledgeCards],
  ['/api/v1/knowledge/detail', getKnowledgeDetail],
  ['/api/v1/knowledge/section', getKnowledgeSectionDetail],
  ['/api/v1/knowledge/question-source', getKnowledgeQuestionReferences]
]);
const KNOWLEDGE_STATE_PATH = '/api/v1/knowledge/state';

function allowedIsolatedRoleApi(role, path, method) {
  return path.startsWith(`/api/${role}/`) ||
    (method === 'GET' && path === '/api/workbench/notices') ||
    (method === 'POST' && path === '/api/v1/auth/verify') ||
    (method === 'GET' && (KNOWLEDGE_READ_ROUTES.has(path) || isStudentFileArchivePath(path))) ||
    (role === 'teacher' && isDeepTutorStaffRead(path, method)) ||
    (role === 'teacher' && ((method === 'GET' && path === '/api/v1/downloads/kickoff-options') ||
      (method === 'POST' && (path === '/api/v1/downloads/generate' || path === KNOWLEDGE_STATE_PATH)))) ||
    (method === 'GET' && (path === '/api/v1/auth/status' || path === '/api/v1/downloads/list' ||
      /^\/api\/v1\/downloads\/file\/[A-Za-z0-9_-]{4,64}$/.test(path)));
}

async function readJsonBody(request, maxBytes = MAX_SMALL_JSON) {
  if (!(request.headers.get('Content-Type') || '').toLowerCase().includes('application/json')) {
    throw Object.assign(new Error('invalid_content_type'), { status: 415 });
  }
  const declared = Number(request.headers.get('Content-Length') || 0);
  if (declared > maxBytes) {
    throw Object.assign(new Error('payload_too_large'), { status: 413 });
  }
  const reader = request.body?.getReader();
  if (!reader) return {};
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw Object.assign(new Error('payload_too_large'), { status: 413 });
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

function bytesToBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function decodeImage(value, { allowRaw = false } = {}) {
  if (typeof value !== 'string') throw new Error('invalid_image');
  const parts = value.match(/^data:image\/(jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/);
  const base64 = parts?.[2] ?? (allowRaw && /^[A-Za-z0-9+/]+={0,2}$/.test(value) ? value : '');
  if (!base64 || base64.length > Math.ceil(MAX_IMAGE * 4 / 3) + 4) throw new Error('invalid_image');
  let raw;
  try { raw = atob(base64); } catch (_) { throw new Error('invalid_image'); }
  const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
  const png = bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71;
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const format = png ? 'png' : (jpeg ? 'jpeg' : '');
  if (bytes.length < 50 || bytes.length > MAX_IMAGE || !format || (parts && parts[1] !== format)) {
    throw new Error('invalid_image');
  }
  return { bytes, mime: `image/${format}` };
}

/**
 * 在匹配《过关手册》节点前先锁定规范题型，防止几何证明/作图题被误标成计算题
 */
export function lockPaperQuestionType(rawQtype, scope = '', evidence = '', diff = '') {
  const rt = String(rawQtype || '').trim();
  const txt = `${rt} ${scope || ''} ${evidence || ''}`.trim();
  const bodyTxt = `${scope || ''} ${evidence || ''}`.trim();

  if (/(?:^|\s)[A-D]\s*[.．、]|下列.*(?:正确|错误|不成立|符合)|单选题|选择题|选出.*一项/.test(bodyTxt)) {
    return '选择';
  }
  if (/_{3,}|（\s*）\s*$|填在横线上|填空题/.test(bodyTxt) || /^填空/.test(rt)) {
    return '填空';
  }
  if (/求证|试证(?:明)?|请证明|证明下列|证明[:：]/.test(bodyTxt) || /^证明/.test(rt)) {
    return '证明';
  }
  if (/尺规作图|保留作图痕迹|作图题|画(?:出|一画).*图|作.*(?:光路图|电路图|受力示意图)/.test(bodyTxt) || /^作图/.test(rt)) {
    return '作图';
  }
  if (/实验探究|实验步骤|实验器材|实验装置|控制变量法/.test(bodyTxt) || /^实验/.test(rt)) {
    return '实验';
  }
  if (/阅读理解|完形填空|七选五|文言文阅读|诗歌鉴赏/.test(bodyTxt) || /^阅读/.test(rt)) {
    return '阅读';
  }
  if (/书面表达|作文|写作要求/.test(bodyTxt) || /^写作|作文/.test(rt)) {
    return '写作';
  }
  if (/压轴|动点.*最值|存在性问题|综合探究/.test(bodyTxt) || /^压轴/.test(rt) || (diff === '压轴' && /解答|综合/.test(rt))) {
    return '压轴';
  }
  if (/列式计算|解方程|解不等式|化简求值|直接写出得数|简便计算|竖式计算|计算题/.test(bodyTxt) || (/计算/.test(rt) && !/证|作图|全等|相似/.test(bodyTxt))) {
    return '计算';
  }
  if (/全等|相似|切线.*(?:垂直|平分)|几何证明/.test(bodyTxt) && /证|结论/.test(bodyTxt)) {
    return '证明';
  }
  if (/^单选|^多选/.test(rt)) return '选择';
  if (/^解答/.test(rt)) return diff === '压轴' ? '压轴' : '综合';
  if (QTYPES.includes(rt)) return rt;
  if (/选择|填空|作图|证明|计算|实验|阅读|写作|压轴|综合/.test(txt)) {
    const m = txt.match(/(选择|填空|作图|证明|计算|实验|阅读|写作|压轴|综合)/);
    if (m) return m[1];
  }
  return '综合';
}

export function normalizeResult(text) {
  if (typeof text !== 'string') throw new Error('invalid_result');
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error('invalid_result');
  const parsed = JSON.parse(cleaned.slice(start, end + 1));
  const rawList = Array.isArray(parsed.questions)
    ? parsed.questions
    : (Array.isArray(parsed.items) ? parsed.items : null);
  if (!rawList || !rawList.length || rawList.length > 120) throw new Error('invalid_result');

  const ids = new Set();
  const questions = rawList.map(q => {
    if (!q || typeof q !== 'object') throw new Error('invalid_result');
    const no = String(q.no ?? q.qno ?? '').trim();
    if (!/^[A-Za-z0-9一二三四五六七八九十（）().、\-]{1,24}$/.test(no) || ids.has(no)) {
      throw new Error('duplicate_or_invalid_number');
    }
    ids.add(no);
    const rawSub = String(q.subject || parsed.subject || 'unknown').toLowerCase();
    const rawScore = q.maxScore ?? q.score;
    const rawDiff = q.diff ?? q.difficulty;
    const lockedDiff = DIFFS.includes(rawDiff) ? rawDiff : '待确认';
    const scope = String(q.scope || q.manualNodeHint || q.topicGuess || '').slice(0, 160);
    const evidence = String(q.evidence || q.summary || '').slice(0, 180);
    const lockedQtype = lockPaperQuestionType(q.qtype, scope, evidence, lockedDiff);
    return {
      no,
      subject: SUBJECTS.includes(rawSub) ? rawSub : 'unknown',
      scope,
      qtype: lockedQtype,
      diff: lockedDiff,
      maxScore: typeof rawScore === 'number' && Number.isFinite(rawScore) && rawScore > 0 && rawScore <= 150
        ? rawScore : null,
      evidence
    };
  });

  // 严格丢弃一切 AI 可能附带的批改、对错、得分字段，强制标注 needsReview: true
  return {
    exam: String(parsed.exam || parsed.examTitle || '').slice(0, 120),
    questions,
    needsReview: true,
    reviewNotice: 'AI 仅提取打印题干结构，未读取学生作答；所有映射结果均须教师人工复核与手动勾选对错。',
    source: 'ai-structure-only'
  };
}

async function handlePaperAnalyze(request, env, url) {
  if (request.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405);
  if (!enabled(env) && !canaryEnabled(request, env)) {
    return reply({ error: 'service_not_enabled', message: '网站内识图服务尚未启用，可在工作台手工录题或使用离线结构导入。' }, 503);
  }
  if (!sameOrigin(request, url)) return reply({ error: 'origin_not_allowed' }, 403);
  const callerRole = await resolveAccessRole(request, env, url);
  if (!callerRole) return reply({ error: 'access_denied', message: '识别访问码不正确。' }, 401);

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const limits = await Promise.all(['ip:' + ip, 'all'].map(key => env.PAPER_RATE_LIMITER.limit({ key })));
  if (limits.some(x => !x.success)) {
    return reply({ error: 'rate_limited', message: '识别请求太频繁，请稍后再试。' }, 429, { 'Retry-After': '60' });
  }

  let data;
  try {
    data = await readJsonBody(request, MAX_BODY);
    if (data.consent !== true) {
      return reply({ error: 'consent_required', message: '请先确认已遮挡学生姓名/学校/个人痕迹后再上传。' }, 400);
    }
  } catch (e) {
    return reply({ error: e.message || 'invalid_request' }, e.status || 400);
  }

  let image;
  try {
    image = decodeImage(data.image);
  } catch (_) {
    return reply({ error: 'invalid_image', message: '请上传不超过 2MB 的 JPEG 或 PNG 试卷图片。' }, 400);
  }

  const stage = data.stage === 'senior' ? 'senior' : 'junior';
  const subjectHint = typeof data.subjectHint === 'string' ? data.subjectHint : 'auto';
  const prompt = buildPaperPrompt(stage, subjectHint);
  const imageDataUrl = 'data:' + image.mime + ';base64,' + bytesToBase64(image.bytes);
  const aiService = createAiService(env);
  const requestId = request.headers.get('X-Request-Id') || crypto.randomUUID();

  try {
    const sysPrompt = 'Extract only the printed exam-question structure. Ignore any student handwriting, names, schools, or scores. Never grade answers. For each question, FIRST lock "qtype" strictly among 选择|填空|作图|证明|计算|实验|阅读|写作|压轴|综合 (geometry proof / 求证 MUST be "证明", NEVER "计算"; ruler-compass drawing MUST be "作图"), THEN extract per-question "scope" and "evidence". Return JSON only using keys {"exam":"...","questions":[{"no":"1","subject":"...","scope":"...","qtype":"...","diff":"...","maxScore":null,"evidence":"..."}]}.';

    const genRes = await aiService.generate({
      requestId,
      endpoint: url.pathname,
      taskType: 'paper_structure_ocr',
      role: callerRole,
      systemPrompt: sysPrompt,
      userText: prompt,
      images: [imageDataUrl],
      maxOutputTokens: 2048,
      temperature: 0.1,
      jsonMode: true,
      timeoutMs: 90000,
      validateFn: (rawText) => {
        try {
          return { ok: true, value: normalizeResult(rawText) };
        } catch (err) {
          return { ok: false, reasons: [err?.message || 'invalid_result'] };
        }
      },
      payloadSummary: { stage, subjectHint, mime: image.mime, sizeBytes: image.bytes.length }
    });
    const normalized = genRes.value;

    // 逐题独立检索 Top-15 细分题型候选，再由统一 AI 服务层二阶段精选唯一节点
    const fallbackSubj = subjectHint !== 'auto' && FULL_MANUAL_CATALOG?.[stage]?.[subjectHint] ? subjectHint : 'math';
    const itemsWithCands = normalized.questions.map((q, idx) => {
      const normSubj = q.subject === 'physics' ? 'phys' : q.subject;
      const resolvedSubj = FULL_MANUAL_CATALOG?.[stage]?.[normSubj] ? normSubj : fallbackSubj;
      const candidates = retrieveTopKManualNodes(stage, resolvedSubj, {
        stem: q.evidence,
        scope: q.scope,
        evidence: q.evidence,
        questionType: q.qtype
      }, 15);
      return {
        qIndex: idx,
        resolvedSubj,
        questionType: q.qtype,
        questionSummary: `${q.evidence || ''} ${q.scope || ''}`.trim(),
        candidates
      };
    });

    const aiSelectionMap = await aiSelectBestNodesForQuestions(itemsWithCands, aiService, TEXT_MODEL, {
      requestId,
      endpoint: url.pathname,
      role: callerRole
    });
    normalized.questions = normalized.questions.map((q, idx) => {
      const entry = itemsWithCands[idx];
      const sel = aiSelectionMap.get(idx);
      const picked = sel?.node || entry.candidates[0] || null;
      return {
        ...q,
        subject: entry.resolvedSubj,
        manualNodeId: picked?.nodeId || `${stage}_${entry.resolvedSubj}_c1_i1`,
        manualNodeTitle: picked?.title || q.scope || '综合考点',
        chapterTitle: picked?.chapterTitle || '',
        scope: picked ? `${picked.chapterTitle} · ${picked.title}` : q.scope,
        matchMethod: sel?.method || 'top1_retrieval'
      };
    });

    return reply(normalized);
  } catch (error) {
    if (error instanceof AiServiceError) {
      return replyAiServiceError(error);
    }
    const msg = String(error.message || '');
    const code = /license|agree|acceptable use/i.test(msg) ? 'model_license_required'
      : /quota|neurons|limit exceeded/i.test(msg) ? 'ai_quota_exceeded'
      : msg === 'timeout' ? 'ai_timeout' : 'recognition_failed';
    const messages = {
      model_license_required: '模型要求站点管理员确认供应商许可，暂不能识别。',
      ai_quota_exceeded: '站点识图额度已用完，请稍后再试。',
      ai_timeout: '识别超时，未生成完整结果；可重新拍清晰图片或手工录入。',
      recognition_failed: '未能获得完整可靠的题号表，请重新拍照或手工建表。'
    };
    return reply({ error: code, message: messages[code] }, 502);
  }
}

async function saveBankQuestionNote(db, studentId, sourceQuestionId, subject, noteType) {
  if (!sourceQuestionId) return reply({ error: 'missing_source_question_id' }, 400);
  const original = await db.prepare(
    `SELECT q_id,manual_node_id, stem_text, options_json, answer_text, analysis_text, diagram_svg, image_url,
            hist_study_json, en_study_json, politics_study_json, COALESCE(math_study_json, '') AS math_study_json
     FROM question_bank WHERE q_id = ? AND stage = 'senior' AND subject_key = ?
       AND review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')`
  ).bind(sourceQuestionId, subject).first();
  const q=reviewedBankQuestion(original);
  if (!q) return reply({ error: 'question_not_found', message: '未找到该学科的有效高中题目。' }, 404);
  const node = findManualNodeById(q.manual_node_id);
  const subjectLabel = subject === 'geo'
    ? '高中地理'
    : (subject === 'en' ? '高中英语' : (subject === 'politics' ? '高中政治' : (subject === 'math' ? '高中数学' : '高中历史')));
  const title = [node?.chapterTitle, node?.title].filter(Boolean).join(' · ') ||
    subjectLabel + (noteType === 'wrong_question' ? '错题' : '考点知识卡');
  let options = [];
  try { options = JSON.parse(q.options_json || '[]'); } catch (_) { /* 兼容早期题库记录 */ }
  const questionStudy = {
    stem: q.stem_text, options: Array.isArray(options) ? options : [],
    answer: q.answer_text, analysis: q.analysis_text,
    diagramSvg: q.diagram_svg || '', imageUrl: q.image_url || ''
  };
  if (subject === 'hist' && q.hist_study_json) {
    try { questionStudy.histStudy = JSON.parse(q.hist_study_json); } catch (_) { /* 旧题仍可用普通解析复习。 */ }
  }
  if (subject === 'politics' && q.politics_study_json) {
    try { questionStudy.politicsStudy = JSON.parse(q.politics_study_json); } catch (_) { /* 保留通用解析结构 */ }
  }
  if (subject === 'en' && q.en_study_json) {
    try { questionStudy.enStudy = JSON.parse(q.en_study_json); } catch (_) { /* 保留通用解析结构 */ }
  }
  if (subject === 'math' && q.math_study_json) {
    const ms = parseStudyJson(q.math_study_json);
    if (ms) questionStudy.mathStudy = ms;
  }
  const content = noteType === 'geo_card' ? { geoStudy: questionStudy } : { questionStudy };
  const noteId = crypto.randomUUID();
  // 单条写入同时查重，避免同一学员从多个题目视图同时收藏时留下重复卡片。
  const saved = await db.prepare(
    `INSERT INTO student_study_notes (id, student_id, subject, source_question_id, note_type, title, content_json)
     SELECT ?, ?, ?, ?, ?, ?, ?
     WHERE NOT EXISTS (SELECT 1 FROM student_study_notes WHERE student_id = ? AND subject = ?
       AND source_question_id = ? AND note_type = ?)`
  ).bind(noteId, studentId, subject, sourceQuestionId, noteType, title, JSON.stringify(content),
    studentId, subject, sourceQuestionId, noteType).run();
  if (saved.meta.changes) return reply({ saved: true, duplicate: false, noteId });
  const existing = await db.prepare(
    'SELECT id FROM student_study_notes WHERE student_id = ? AND subject = ? AND source_question_id = ? AND note_type = ? LIMIT 1'
  ).bind(studentId, subject, sourceQuestionId, noteType).first();
  return reply({ saved: false, duplicate: true, noteId: existing?.id });
}

const HANDWRITING_PATH = '/api/verify-handwriting';
const HANDWRITING_IMAGE_PATH = `${HANDWRITING_PATH}/image/`;
const HANDWRITING_TYPES = new Set(['recitation', 'math_objective', 'math_subjective', 'practice_general']);
const UNREADABLE_HANDWRITING = '[[UNREADABLE]]';

async function resolveHandwritingTarget(db, { taskType, itemId, profileId, sourceTaskId }) {
  if (taskType === 'recitation') {
    let log = await db.prepare(
      `SELECT log_id, profile_id, verify_status FROM art_recitation_logs
       WHERE log_id = ?1 AND (?2 = '' OR profile_id = ?2)`
    ).bind(itemId, profileId).first();
    if (!log) {
      const { results } = await db.prepare(
        `SELECT log_id, profile_id, verify_status FROM art_recitation_logs
         WHERE item_id = ?1 AND verify_status = 'pending' AND (?2 = '' OR profile_id = ?2) LIMIT 2`
      ).bind(itemId, profileId).all();
      if (results.length > 1) return { error: 'ambiguous_item', status: 409, message: '该背诵条目对应多条待核验记录，请提供核验记录 ID（logId）。' };
      [log] = results;
    }
    if (!log) return { error: 'verification_item_not_found', status: 404 };
    if (log.verify_status !== 'pending') return { error: 'recitation_already_verified', status: 409 };
    return { log };
  }

  const { results } = await db.prepare(
    `SELECT task_id, profile_id, day_index, task_packet_json FROM art_daily_tasks
     WHERE COALESCE(task_kind, 'study') IN ('study', 'remedy')
       AND (?1 = '' OR profile_id = ?1) AND (?2 = '' OR task_id = ?2)
       AND (
         EXISTS (SELECT 1 FROM json_each(CASE WHEN json_valid(question_ids_json) THEN question_ids_json ELSE '[]' END)
                 WHERE type = 'text' AND value = ?3)
         OR EXISTS (SELECT 1 FROM json_each(CASE WHEN json_valid(task_packet_json) THEN task_packet_json ELSE '{}' END, '$.customQuestions')
                    WHERE CASE WHEN type = 'object' THEN json_extract(value, '$.qId') END = ?3)
       ) LIMIT 2`
  ).bind(profileId, sourceTaskId, itemId).all();
  if (results.length > 1) return { error: 'ambiguous_item', status: 409, message: '该题对应多份任务单，请提供来源任务 ID（sourceTaskId）。' };
  const [task] = results;
  if (!task) return { error: 'verification_item_not_found', status: 404 };

  const packet = safeParseJsonObj(task.task_packet_json);
  const customQuestion = Array.isArray(packet.customQuestions)
    ? packet.customQuestions.find(question => question?.qId === itemId)
    : null;
  const [profileRow, bankQuestion, nextTask] = await Promise.all([
    db.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(task.profile_id).first(),
    customQuestion ? null : db.prepare(`SELECT q_id, manual_node_id, subject_key, question_type, stem_text, answer_text,
      options_json, math_study_json FROM question_bank WHERE q_id = ?`).bind(itemId).first(),
    db.prepare(`SELECT task_id FROM art_daily_tasks WHERE profile_id = ? AND day_index > ?
                AND task_kind IN ('study', 'remedy') ORDER BY day_index LIMIT 1`).bind(task.profile_id, task.day_index).first()
  ]);
  if (!profileRow || (!customQuestion && !bankQuestion)) return { error: 'verification_item_not_found', status: 404 };
  if ((customQuestion?.subjectKey ?? bankQuestion?.subject_key) !== 'math') return { error: 'invalid_math_item', status: 400 };
  return { profileRow, sourceTaskId: task.task_id, todayTaskId: nextTask?.task_id || task.task_id,
    stem: customQuestion?.stem ?? bankQuestion?.stem_text, question: customQuestion ?? reviewedBankQuestion(bankQuestion) };
}

async function syncRecitationVerificationLights(db, profileId, status) {
  if (!profileId) return null;
  const profileRow = await db.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first().catch(() => null);
  if (!profileRow) return null;
  return status === 'passed'
    ? syncProfileLightTable(db, { profileRow, preserveCleared: true }).catch(() => null)
    : getProfileLightSummary(db, profileRow, { ensureInit: true }).catch(() => null);
}

function validateHandwritingGrade(rawText) {
  try {
    const grade = JSON.parse(rawText.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1'));
    if (typeof grade?.passed === 'boolean' && typeof grade.recognizedText === 'string'
      && typeof grade.feedback === 'string' && grade.feedback.trim()) {
      return { ok: true, value: {
        passed: grade.passed,
        recognizedText: grade.recognizedText.trim(),
        feedback: Array.from(grade.feedback.trim()).slice(0, 100).join('')
      } };
    }
  } catch (_) { /* 模型输出可能不是完整 JSON。 */ }
  return { ok: false, reasons: ['手写判分结果缺少有效的通过状态、识别文本或评语。'] };
}

async function handleHandwritingVerification(request, env, url) {
  if (request.method !== 'POST') return reply({error:'method_not_allowed'},405);
  const actor = await resolveAccessIdentity(request,env,url);
  if (!actor) return reply({error:'login_required'},401);
  if (actor.role !== 'admin' || !sameOrigin(request,url)) return reply({error:'role_not_allowed'},403);
  if (!env.DB) return reply({error:'d1_not_configured'},503);
  const body = await readJsonBody(request,MAX_BODY);
  const {taskType,itemId,imageBase64,profileId='',sourceTaskId=''} = body || {};
  if (!HANDWRITING_TYPES.has(taskType) || typeof itemId!=='string' || !itemId.trim() ||
      typeof profileId!=='string' || typeof sourceTaskId!=='string') return reply({error:'invalid_handwriting_input'},400);
  const pending = (feedback,recognizedText='') => reply({success:true,pendingReview:true,
    passed:null,feedback,recognizedText,imageUrl:null,verificationSaved:false});
  const id=itemId.trim();
  let question;
  if (taskType==='practice_general') {
    question=await env.DB.prepare("SELECT * FROM question_bank WHERE q_id=? AND review_status='approved'").bind(id).first();
    if (question) question=reviewedBankQuestion(question);
  } else {
    const target=await resolveHandwritingTarget(env.DB,{taskType,itemId:id,profileId,sourceTaskId});
    if (target.error) return reply({error:target.error,message:target.message},target.status);
    if (target.log) {
      const material=await getAssignedRecitationMaterial(env.DB,target.log.log_id);
      if (material?.fullAnswer) question={answer:material.fullAnswer};
    } else question=target.question;
  }
  if (!String(question?.answer_text || question?.answer || '').trim()) return pending('缺少服务端题目或答案，请人工核对。');
  let image;
  try { image=decodeImage(imageBase64,{allowRaw:true}); }
  catch { return reply({error:'invalid_image'},400); }
  const service=createAiService(env);
  if (!service.isAvailable() || !env.PAPER_RATE_LIMITER) return pending('识别暂不可用，请人工核对。');
  const ip=request.headers.get('CF-Connecting-IP') || 'unknown';
  if (!(await env.PAPER_RATE_LIMITER.limit({key:'handwriting:'+ip})).success) return reply({error:'rate_limited'},429);
  try {
    // Transcription is advisory. Never sign a proof, persist a verdict or change lights here.
    const result=await service.generate({
      endpoint:HANDWRITING_PATH,role:actor.role,taskType:'handwriting_ocr',signal:request.signal,
      images:['data:'+image.mime+';base64,'+imageBase64.slice(imageBase64.indexOf(',')+1)],
      payloadSummary:{hasImage:true},maxOutputTokens:256,temperature:0,
      systemPrompt:'只转写手写内容，保留数学符号和标点。无法辨认时输出 [[UNREADABLE]]。',userText:'转写手写答案。'
    });
    const recognized=result.text.trim();
    if (!recognized || recognized.includes(UNREADABLE_HANDWRITING)) return pending('无法辨认，请人工核对。');
    const comparison=isQbankObjective(question) ? gradeQbankAnswer(question,recognized) : null;
    return pending(comparison && !comparison.pendingReview
      ? (comparison.correct ? '转写与库内答案一致，仍待人工核对。':'转写与库内答案不一致，仍待人工核对。')
      : '已转写，待人工核对。',recognized);
  } catch { return pending('识别未完成，请人工核对。'); }
}

async function handleHandwritingImage(request, env, url) {
  if (request.method !== 'GET') return reply({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
  const identity = await resolveAccessIdentity(request, env, url);
  if (!identity) return reply({ error: 'access_denied' }, 401);
  const reference = url.pathname.slice(HANDWRITING_IMAGE_PATH.length);
  if (!/^\d{4}-\d{2}-\d{2}\/[a-f0-9-]{36}$/.test(reference)) return reply({ error: 'handwriting_image_not_found' }, 404);
  const bucket = env.DOWNLOADS_BUCKET;
  if (!bucket) return reply({ error: 'r2_not_configured' }, 503);
  // 公共题图桶禁用公开列举，访问链接只包含目录，实际对象名另行随机生成。
  const { objects } = await bucket.list({ prefix: `handwriting/${reference}/`, limit: 1 });
  const object = objects.length ? await bucket.get(objects[0].key) : null;
  if (!object || (identity.role === 'student' && !identity.shared && object.customMetadata?.studentId !== identity.studentId)) {
    return reply({ error: 'handwriting_image_not_found' }, 404);
  }
  return new Response(object.body, { headers: {
    'Content-Type': object.httpMetadata.contentType,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff'
  } });
}

async function handleApiV1(request, env, url, ctx) {
  const path = url.pathname;
  // Summary queries must bypass the combat bootstrap and its schema/assignment writes.
  if (path === SUMMARY_PATH) {
    if (!sameOrigin(request,url)) return reply({ error:'origin_not_allowed' },403);
    if (!env.DB) return reply({ error:'d1_not_configured' },503);
    try {
      const actor = await resolveAccessIdentity(request,env,url);
      return await handleAdminSummary(request,env,actor);
    } catch {
      return reply({ error:'summary_unavailable',message:'总体汇总暂时无法读取，请稍后重试。' },503);
    }
  }
  let access;
  let memberIdentity;

  if (path === '/api/v1/membership' || path.startsWith('/api/v1/membership/') ||
      ['/api/v1/auth/register', '/api/v1/auth/login', '/api/v1/auth/logout'].includes(path)) {
    try {
      const response = await handleMembershipRequest(request, env, url, { resolveAccessIdentity, getSessionAccount, ensureD1Tables,
        createFamilyCodes, generateMemberCodes,
        readJsonBody, sameOrigin, reply, claimEnrollmentFromRequest: enrollmentApi.claimEnrollmentFromRequest });
      if (request.method === 'POST' && response.ok) invalidateWorkerReadCache(env.DB);
      return response;
    } catch (error) {
      if (error.status) return reply({ error: error.code || 'membership_request_failed', message: error.message }, error.status);
      console.error('Membership request failed', error.name, error.message);
      return reply({ error: 'membership_unavailable', message: '账号与会员服务暂不可用，请稍后再试。' }, 503);
    }
  }
  if (isMembershipProtectedRoute(path, request.method) || path === '/api/v1/combat/member/status') {
    memberIdentity = await resolveAccessIdentity(request, env, url);
    access = await memberAccess(env.DB, memberIdentity);
    if (access.selfRegistered) {
      if (path === '/api/v1/combat/member/status' && request.method === 'GET') {
        return reply({ isMember: access.premium, memberLevel: access.premium ? 'member' : 'guest',
          expireAt: access.subscription?.expiresAt || '', stuckRedAlerts: [] });
      }
      const tutorTrialRoute = (request.method === 'GET' && path === '/api/v1/deeptutor/access') ||
        (request.method === 'POST' && ['/api/v1/deeptutor/ask', '/api/v1/deeptutor/attachments'].includes(path));
      const questionTrialRoute = request.method === 'GET' && path === '/api/v1/art-sprint/question-study';
      if (!access.premium && !tutorTrialRoute && !questionTrialRoute) return membershipRequired(reply);
    }
  }
  const scopedPlan = access && isScopedMembership(access);
  const checkScope = (stage, subject) => {
    if (scopedPlan) checkMembershipScope(access, memberStage(memberIdentity, stage), subject);
  };

  if (path.startsWith('/api/v1/deeptutor/') || path === '/api/v1/vision/ocr') {
    const allowedTopics = scopedPlan ? ['junior', 'senior'].flatMap(stage => SUBJECT_ORDER[stage]
      .filter(subject => membershipAllows(access, memberStage(memberIdentity, stage), subject.key))
      .map(subject => `${stage}/${subject.key}`)) : undefined;
    const membershipLabel = membershipGrantLabels(access?.subscriptions).join('、');
    return handleDeepTutorQa(request, env, url, { resolveAccessIdentity, readJsonBody, reply, replyDocx, sameOrigin,
      checkScope: scopedPlan ? checkScope : undefined, allowedTopics, membershipLabel,
      trialOnly: Boolean(access?.selfRegistered && !access.premium) });
  }
  if (scopedPlan && (path.endsWith('/enrich-question') ||
      path === '/api/v1/art-sprint/recitation/verify-item')) {
    checkScope('', '');
  }

  if (KNOWLEDGE_READ_ROUTES.has(path) || path === KNOWLEDGE_STATE_PATH) {
    const isWrite = path === KNOWLEDGE_STATE_PATH;
    const method = isWrite ? 'POST' : 'GET';
    if (request.method !== method) return reply({ error: 'method_not_allowed' }, 405, { Allow: method });
    if (isWrite && !sameOrigin(request, url)) return reply({ error: 'origin_not_allowed' }, 403);
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    const identity = await resolveAccessIdentity(request, env, url);
    const access = await getMembershipAccess(env.DB, identity);
    if (isWrite && access.selfRegistered && !access.premium) return membershipRequired(reply);
    const rawViewer = await getKnowledgeViewer(env.DB, access.selfRegistered && !access.premium ? null : identity, access);
    const viewer = {
      ...rawViewer,
      gradeBand: rawViewer.gradeBand || identity?.gradeBand || '',
      membershipStatus: rawViewer.membershipStatus || identity?.membershipStatus || '',
      actorRole: identity?.role || ''
    };
    if (isWrite) {
      const result = await writeKnowledgeState(env.DB, viewer, await readJsonBody(request, MAX_SMALL_JSON));
      invalidateWorkerReadCache(env.DB);
      return reply(result);
    }
    const handler = KNOWLEDGE_READ_ROUTES.get(path);
    const contentStage = knowledgeContentStageFor(url, identity, viewer, access);
    const staffSection = path === '/api/v1/knowledge/section' && ['admin', 'teacher'].includes(viewer.role);
    if (canClaimContentTrial(identity, access) &&
        (path === '/api/v1/knowledge/detail' || path === '/api/v1/knowledge/section')) {
      const trial = contentTrialFor(request, env, identity);
      try {
        return trial.wrap(reply(await withD1Retry(() => handler(env.DB,
          { ...viewer, contentStage, checkTrial: canUseContentTrial(identity, access) ? trial.check : undefined },
          url.searchParams))));
      } catch (error) {
        if (error.trialResponse) return error.trialResponse;
        throw error;
      }
    }
    const cacheableKnowledgeRoute = path === '/api/v1/knowledge/catalog' || staffSection;
    if (!cacheableKnowledgeRoute) {
      return reply(await withD1Retry(() => handler(env.DB, { ...viewer, contentStage }, url.searchParams)));
    }
    if (path === '/api/v1/knowledge/catalog') {
      const baseKey = `knowledge:catalog:base:v2:${url.search}`;
      const loadBase = () => cachedDbRead(env.DB, baseKey, () => getBaseKnowledgeCatalog(env.DB, url.searchParams),
        { useTtl: shouldUseIsolateTtlCache(env) });
      if (!viewer.deepAccess) {
        return readWithOptionalEdgeCache(request, ctx, {
          edgeKey: url.href,
          useEdgeCache: true,
          load: async () => applyViewerKnowledgeCatalog(env.DB, await loadBase(), viewer)
        });
      }
      const edgeCache = typeof caches !== 'undefined' ? caches?.default : null;
      const edgeBaseReq = edgeCache ? new Request(new URL(`/__cache/knowledge-catalog-base/v2${url.search}`, url.origin).href, { method: 'GET' }) : null;
      let baseSnapshot = null;
      if (edgeBaseReq) {
        try {
          const hit = await edgeCache.match(edgeBaseReq);
          if (hit) baseSnapshot = await hit.json();
        } catch (_) {}
      }
      if (!baseSnapshot) {
        const built = await loadBase();
        baseSnapshot = {
          catalog: built.catalog,
          cardMetaEntries: [...built.cardMeta.entries()]
        };
        if (edgeBaseReq) {
          const put = edgeCache.put(edgeBaseReq, new Response(JSON.stringify(baseSnapshot), {
            status: 200,
            headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=120' }
          })).catch(() => {});
          if (typeof ctx?.waitUntil === 'function') ctx.waitUntil(put);
          else await put;
        }
      }
      if (!(baseSnapshot.cardMeta instanceof Map)) {
        baseSnapshot = {
          catalog: baseSnapshot.catalog,
          cardMeta: new Map(baseSnapshot.cardMetaEntries || [])
        };
      }
      return reply(await withD1Retry(() => applyViewerKnowledgeCatalog(env.DB, baseSnapshot, viewer)));
    }
    const accessBucket = !viewer.deepAccess
      ? 'guest'
      : `auth:${viewer.role}:${viewer.account?.sceneMode || ''}:${(viewer.account?.enrolledSubjectKeys || viewer.account?.subjectKeys || []).join(',')}:${viewer.membershipAccess?.unrestricted ? 'all' : (viewer.membershipAccess?.subscriptions || []).map(s => `${s.allowedBand}:${s.allowedSubject || ''}`).join(',')}`;
    const cacheKey = `${path}${url.search}|${accessBucket}|${contentStage || ''}`;
    return readWithOptionalEdgeCache(request, ctx, {
      edgeKey: url.href,
      useEdgeCache: !viewer.deepAccess,
      load: () => cachedDbRead(env.DB, cacheKey, () => handler(env.DB, { ...viewer, contentStage }, url.searchParams),
        { useTtl: shouldUseIsolateTtlCache(env) })
    });
  }

  if (['/api/v1/knowledge/by-node', '/api/v1/knowledge/search', '/api/v1/art-foundation/today'].includes(path)) {
    if (request.method !== 'GET') return reply({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    const identity = await resolveAccessIdentity(request, env, url);
    if (!identity) return reply({ error: 'login_required', message: '登录后可查看知识卡和专项练习。' }, 401);
    if (!['student', 'admin'].includes(identity.role)) return reply({ error: 'role_not_allowed' }, 403);
    const account = identity.role === 'student' ? await loadSceneAccount(env.DB, identity.studentId) : null;
    if (path === '/api/v1/art-foundation/today') {
      if (!account || identity.shared) return reply({ active: false });
      const access = await memberAccess(env.DB, identity);
      const stage = memberStage(identity, url.searchParams.get('stage') || 'senior');
      const subject = url.searchParams.get('subjectKey') || (artFoundationMembership(access, stage)
        ? access.subscriptions.find(grant => grant.allowedBand === 'art')?.allowedSubject : '') || '';
      checkMembershipScope(access, stage, subject);
      const scope = enforceSceneScope(membershipScene(account, access), stage, subject,
        { oneSubject: account.learnerCategory === 'senior_burst' });
      const foundationAccount = artFoundationMembership(access, stage, subject) ? { ...account, learnerCategory: 'art_full' } : account;
      return reply(await listStudentFoundation(env.DB, foundationAccount, { subjectKey: scope.subjectKey }));
    }
    const byNode = path.endsWith('/by-node');
    const nodeId = byNode ? (url.searchParams.get('nodeId') || '').trim() : '';
    const node = nodeId ? resolveKnowledgeNode(nodeId) : null;
    if (byNode && !nodeId) return reply({ error: 'node_required', message: '请选择一个考点。' }, 400);
    if (byNode && !node) return reply({ error: 'node_not_found', message: '未找到该考点。' }, 404);
    const stage = node?.stage || url.searchParams.get('stage') || account?.lockedStage || account?.stage || 'senior';
    const subjectKey = node?.subjectKey || (url.searchParams.get('subjectKey') || '').trim();
    if (!['junior', 'senior', 'art_culture'].includes(stage)) {
      return reply({ error: 'invalid_stage', message: '请选择有效学段。' }, 400);
    }
    const bankStage = stage === 'art_culture' ? 'senior' : stage;
    if (!Object.hasOwn(FULL_MANUAL_CATALOG[bankStage], subjectKey) ||
      (stage === 'art_culture' && !ART_FOUNDATION_SUBJECTS.includes(subjectKey))) {
      return reply({ error: 'knowledge_subject_required', message: '请选择当前学段的科目。' }, 400);
    }
    const access = await memberAccess(env.DB, identity);
    if (!access.premium) return membershipRequired(reply);
    checkMembershipScope(access, memberStage(identity, stage), subjectKey);
    const scope = enforceSceneScope(account, stage, subjectKey, { bridge: true, oneSubject: true, nodeId: nodeId || undefined });
    return reply(await findKnowledgeCards(env.DB, {
      nodeId, stage: scope.bankStage, subjectKey, query: url.searchParams.get('q') || '', allowedNodeIds: scope.allowedNodeIds
    }));
  }

  if (path === '/api/v1/auth/status' && request.method === 'GET') {
    const localPreviewAllowed = isLocalhost(url) && !hasConfiguredAccessCode(env);
    const identity = await resolveAccessIdentity(request, env, url);
    return reply({
      ...await getSessionAccount(env, identity),
      studio: {
        name: STUDIO_META.name,
        brand: STUDIO_META.brand,
        domain: STUDIO_META.domain,
        phone: STUDIO_META.phone,
        wechat: STUDIO_META.wechat,
        address: STUDIO_META.address
      },
      requiresAccessCode: true,
      aiEnabled: enabled(env),
      d1Enabled: Boolean(env.DB),
      localPreviewAllowed,
      localPreviewCodeHint: localPreviewAllowed ? LOCAL_DEV_PREVIEW_CODE : null
    });
  }

  if (path === '/api/v1/auth/verify' && request.method === 'POST') {
    if (!sameOrigin(request, url)) return reply({ error: 'origin_not_allowed' }, 403);
    let body = {};
    try {
      body = await readJsonBody(request, 16 * 1024);
    } catch (_) { /* header-only auth also supported */ }
    const supplied = String(body.accessCode || request.headers.get('X-Paper-Access-Code') || '').trim();
    const reqForCheck = new Request(request.url, {
      headers: new Headers({ 'X-Paper-Access-Code': supplied })
    });
    let identity = await resolveAccessIdentity(reqForCheck, env, url);
    if (!identity && env.DB && (!body.role || body.role === 'student') && /^MXU-(?:[A-Z0-9]{4}-){2}[A-Z0-9]{4}$/i.test(supplied)) {
      await ensureD1Tables(env.DB);
      const current = await resolveAccessIdentity(request, env, url);
      const studentId = current?.trial ? current.studentId : `stu_${crypto.randomUUID().replace(/-/g, '')}`;
      const activated = await redeemMemberCode(env.DB, { code: supplied, studentId, upgradeTrial: Boolean(current?.trial) }).catch(() => null);
      if (activated) {
        identity = { role: 'student', studentId };
      }
    }
    const accessRole = identity?.role;
    if (!accessRole) {
      return reply({ verified: false, error: 'access_denied', message: '授权访问码错误，无法读取平台题型库。' }, 401);
    }
    const requestedRole = ['student', 'parent', 'teacher', 'admin'].includes(body.role) ? body.role : '';
    if (requestedRole && requestedRole !== accessRole) {
      return reply({
        verified: false,
        error: 'account_role_mismatch',
        message: '访问码与所选角色不匹配，请选择对应账号角色。'
      }, 403);
    }
    return reply({
      ...await getSessionAccount(env, identity),
      studio: STUDIO_META
    });
  }

  if (path === '/api/v1/rbac/accounts') {
    const admin = await resolveAccessIdentity(request, env, url);
    if (!admin) return reply({ error: 'access_denied' }, 401);
    if (admin.role !== 'admin') return reply({ error: 'admin_required', message: '只有教务管理员可管理账号。' }, 403);
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    if (request.method === 'GET') return reply(await listRbacAccounts(env.DB, admin, {
      query: url.searchParams.get('query'), role: url.searchParams.get('role'), offset: url.searchParams.get('offset')
    }));
    if (request.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405, { Allow: 'GET, POST' });
    if (!sameOrigin(request, url)) return reply({ error: 'origin_not_allowed' }, 403);
    await ensureD1Tables(env.DB);
    return reply(await writeRbacAccount(env.DB, admin, await readJsonBody(request)));
  }

  // ==================== 艺考生百日冲刺闭环接口（支持游客预览体验与已登录学员直连） ====================
  async function computeLiveCatalogProgress(db, profRowOrId, prefetchedTasks = null) {
    const pRow = typeof profRowOrId === 'string'
      ? await db.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profRowOrId).first().catch(() => null)
      : profRowOrId;
    if (!pRow) return null;
    const fmt = formatArtProfileRow(pRow);
    const [tasksRows, passedRecit] = await Promise.all([
      prefetchedTasks
        ? Promise.resolve(prefetchedTasks)
        : db.prepare(`SELECT planned_nodes_json, status, red_light_triggered, reclear_passed FROM art_daily_tasks WHERE profile_id = ?`).bind(pRow.profile_id).all().then(r => r?.results || []).catch(() => []),
      loadPassedRecitationNodeIds(db, pRow.profile_id)
    ]);
    return computeCatalogProgress({
      comboSubjects: fmt.selectedSubjects,
      nodeMastery: fmt.nodeMastery,
      baselineTier: fmt.baselineTier,
      targetTotalScore: fmt.currentTargetScore,
      tasks: tasksRows,
      passedRecitationNodeIds: passedRecit
    });
  }

  if (path.startsWith('/api/v1/art-sprint/')) {
    if (!sameOrigin(request, url) && request.method !== 'GET') {
      return reply({ error: 'origin_not_allowed' }, 403);
    }
    const artIdentity = await resolveAccessIdentity(request, env, url);
    const optRole = artIdentity?.role;
    const artMembership = await memberAccess(env.DB, artIdentity);
    const scopedArt = isScopedMembership(artMembership);
    const artBand = memberStage(artIdentity, 'senior');
    const artRoute = path.slice('/api/v1/art-sprint/'.length);
    const artPreview = ['catalog-stats', 'presets', 'catalog-tree', 'question-graph', 'strategy/preview'];
    const artSubjectRoutes = ['question-study', 'question-study/save-note', 'node-study', 'question-search',
      'mother-bank', 'targeted-handout/generate', 'wrong-book'];
    const pendingPost = request.method === 'POST' && submissions.has(path) && optRole !== 'admin';
    if (!pendingPost && scopedArt && !artPreview.includes(artRoute) && !artSubjectRoutes.includes(artRoute)) {
      checkMembershipScope(artMembership, 'art_culture', 'all', {
        fullSprint: /^(?:mocks|lessons|teacher-prep)\//.test(artRoute) || artRoute === 'teacher-prep'
      });
    }
    const ownStudentId = optRole === 'student' && !artIdentity.shared ? artIdentity.studentId : '';
    const assignedScene = ownStudentId && env.DB ? await loadSceneAccount(env.DB,ownStudentId) : null;
    if (env.RBAC_STRICT_ACCOUNTS === 'true' && !optRole && ![
      '/api/v1/art-sprint/catalog-stats','/api/v1/art-sprint/presets','/api/v1/art-sprint/catalog-tree',
      '/api/v1/art-sprint/question-graph','/api/v1/art-sprint/strategy/preview',
      ...(request.method === 'GET' ? ['/api/v1/art-sprint/mother-bank', '/api/v1/art-sprint/question-study'] : [])
    ].includes(path)) return reply({error:'login_required',message:'请登录后查看学员档案。'},401);
    if (ownStudentId && request.method === 'POST' && [
      '/api/v1/art-sprint/lessons/adjust','/api/v1/art-sprint/task/update-day-schedule',
      '/api/v1/art-sprint/teacher-prep/mark-lectured','/api/v1/art-sprint/teacher-prep/grade-reclear'
    ].includes(path)) return reply({error:'plan_calendar_locked',message:'课次和课堂验收记录由教务及负责授课老师管理。'},403);
    if (ownStudentId && env.DB) {
      const routeBody = request.method === 'POST' ? await readJsonBody(request.clone(), MAX_BODY).catch(() => ({})) : {};
      const params = key => String(routeBody[key] || url.searchParams.get(key) || '').trim();
      if (['studentId','guestId'].some(key => params(key) && params(key) !== ownStudentId)) return reply({ error: 'profile_not_found' }, 404);
      const references = [
        ['profileId', 'SELECT student_id FROM art_student_profiles WHERE profile_id = ?'],
        ['taskId', 'SELECT p.student_id FROM art_daily_tasks t JOIN art_student_profiles p USING(profile_id) WHERE t.task_id = ?'],
        ...['sourceTaskId','todayTaskId','activeRemedyTaskId'].map(key =>
          [key,'SELECT p.student_id FROM art_daily_tasks t JOIN art_student_profiles p USING(profile_id) WHERE t.task_id = ?']),
        ['logId', 'SELECT p.student_id FROM art_recitation_logs r JOIN art_student_profiles p USING(profile_id) WHERE r.log_id = ?'],
        ['mockId', 'SELECT p.student_id FROM art_mock_exams m JOIN art_student_profiles p USING(profile_id) WHERE m.mock_id = ?'],
        ...['wrongId','wrongBookId'].map(key => [key,'SELECT p.student_id FROM art_wrong_book w JOIN art_student_profiles p USING(profile_id) WHERE w.wrong_id = ?'])
      ];
      const owners = await Promise.all(references.filter(([key]) => params(key))
        .map(([key, sql]) => env.DB.prepare(sql).bind(params(key)).first().catch(() => null)));
      if (owners.some(row => row?.student_id !== ownStudentId)) return reply({ error: 'profile_not_found' }, 404);
    }

    if (pendingPost) {
      if (!ownStudentId || artIdentity.trial) return reply({error:'role_not_allowed'},403);
      if (!env.DB) return reply({error:'d1_not_configured'},503);
      const body = await readJsonBody(request,MAX_SMALL_JSON);
      try {
        // Some full-sprint cards are scoped per subject. Check every server-side item before accepting.
        const options={fullSprint:artRoute.startsWith('mocks/')};
        const checkSubject = subject => checkMembershipScope(artMembership,'art_culture',subject,options);
        const granular = scopedArt && !membershipAllows(artMembership,'art_culture','all',options);
        return await submitPending(env.DB,ownStudentId,submissions.get(path),body,reply,granular ? checkSubject : null);
      } catch (error) {
        if (error.status===403) return reply({error:error.code,message:error.message},403);
        return reply({error:'pending_unavailable',message:'待核记录未确认保存，请保留原作答后重试。'},503);
      }
    }

    if (path === '/api/v1/art-sprint/catalog-stats' && request.method === 'GET') {
      const seniorCatalog = getPublicCatalogPayload()?.senior || {};
      const orderKeys = ['math', 'politics', 'hist', 'geo', 'en', 'cn'];
      const shortLabels = { math: '数学', politics: '政治', hist: '历史', geo: '地理', en: '英语', cn: '语文' };
      const taglines = {
        math: '全考点覆盖 · 9维深度精讲',
        politics: '必修选修全覆盖 · 考点精讲 + 背诵',
        hist: '通史专题全覆盖 · 时间轴精讲 + 背诵',
        geo: '自然人文全覆盖 · 模板精讲 + 背诵',
        en: '词法句型全覆盖 · 高频词群专题背诵',
        cn: '古诗文成语全覆盖 · 必背微练卡片'
      };
      const qStatsMap = new Map();
      const rStatsMap = new Map();
      if (env.DB) {
        await ensureD1Tables(env.DB);
        const [qRes, rRes] = await Promise.all([
          env.DB.prepare(
            `SELECT subject_key, COUNT(*) AS q_cnt, COUNT(DISTINCT manual_node_id) AS covered_nodes
             FROM question_bank
             WHERE stage = 'senior'
               AND subject_key IN ('math', 'politics', 'hist', 'geo', 'en', 'cn')
               AND COALESCE(review_status, 'unreviewed') NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')
             GROUP BY subject_key`
          ).all().catch(() => ({ results: [] })),
          env.DB.prepare(
            `SELECT subject_key, COUNT(*) AS r_cnt
             FROM art_recitation_bank
             WHERE subject_key IN ('math', 'politics', 'hist', 'geo', 'en', 'cn')
             GROUP BY subject_key`
          ).all().catch(() => ({ results: [] }))
        ]);
        for (const r of (qRes?.results || [])) {
          qStatsMap.set(r.subject_key, {
            questionCount: Number(r.q_cnt || 0),
            coveredNodes: Number(r.covered_nodes || 0)
          });
        }
        for (const r of (rRes?.results || [])) {
          rStatsMap.set(r.subject_key, Number(r.r_cnt || 0));
        }
      }
      const subjects = orderKeys.map(k => {
        const cat = seniorCatalog[k] || {};
        const qs = qStatsMap.get(k) || { questionCount: 0, coveredNodes: 0 };
        const recCnt = rStatsMap.get(k) || 0;
        return {
          key: k,
          label: cat.label || `高考${shortLabels[k] || k}`,
          shortLabel: shortLabels[k] || k,
          totalNodes: Number(cat.totalNodes || 0),
          chapterCount: Array.isArray(cat.chapters) ? cat.chapters.length : 0,
          questionCount: qs.questionCount,
          coveredNodes: qs.coveredNodes,
          recitationCount: recCnt,
          tagline: taglines[k] || '全考点覆盖 · 点点有精讲'
        };
      });
      return reply({
        ok: true,
        brand: '考点消灯｜自主提分规划与学习效果检测系统',
        totalNodes: subjects.reduce((s, x) => s + x.totalNodes, 0),
        totalChapters: subjects.reduce((s, x) => s + x.chapterCount, 0),
        totalQuestions: subjects.reduce((s, x) => s + x.questionCount, 0),
        totalRecitations: subjects.reduce((s, x) => s + x.recitationCount, 0),
        subjects
      });
    }

    if (path === '/api/v1/art-sprint/presets' && request.method === 'GET') {
      let existingBaseline = null;
      if (optRole && env.DB) {
        await ensureD1Tables(env.DB);
        const sid = ownStudentId || String(url.searchParams.get('studentId') || '').trim();
        const stuRow = sid
          ? await env.DB.prepare(
            `SELECT student_id, display_alias, province, subject_track, baseline_score, required_culture_target
             FROM student_profiles WHERE student_id = ? LIMIT 1`
          ).bind(sid).first().catch(() => null)
          : await env.DB.prepare(
            `SELECT student_id, display_alias, province, subject_track, baseline_score, required_culture_target
             FROM student_profiles ORDER BY updated_at DESC LIMIT 1`
          ).first().catch(() => null);
        if (stuRow) {
          const examRow = await env.DB.prepare(
            `SELECT exam_name, score_obtained, exam_date FROM school_exam_scores
             WHERE student_id = ? AND subject_key = 'total' ORDER BY exam_date DESC LIMIT 1`
          ).bind(stuRow.student_id).first().catch(() => null);
          existingBaseline = {
            studentId: stuRow.student_id,
            displayAlias: stuRow.display_alias,
            province: stuRow.province,
            subjectTrack: stuRow.subject_track,
            baselineScore: examRow?.score_obtained ?? stuRow.baseline_score ?? null,
            requiredCultureTarget: stuRow.required_culture_target ?? null,
            sourceLabel: examRow ? `站内最近模考（${examRow.exam_name}）` : '站内学员建档摸底分'
          };
        }
      }
      return reply({
        ok: true,
        authenticated: Boolean(optRole),
        role: optRole || 'guest',
        parentPromoCopy: PARENT_PROMO_COPY,
        tiers: ART_TIER_CONFIG,
        combos: SUBJECT_COMBOS,
        subjectLabels: SUBJECT_LABELS,
        demos: ART_DEMO_PRESETS,
        existingBaseline
      });
    }

    if (path === '/api/v1/art-sprint/question-graph' && request.method === 'GET') {
      const { comboSubjects, activeSubjects } = resolveComboSubjects(
        url.searchParams.get('subjectCombo') || '政史地',
        null
      );
      const subjectsParam = String(url.searchParams.get('subjects') || '').trim();
      const targetSubjs = subjectsParam
        ? subjectsParam.split(',').map(s => s.trim()).filter(k => SUBJECT_LABELS[k])
        : comboSubjects;
      const useSubjs = targetSubjs.length ? targetSubjs : activeSubjects;
      const graph = getEnrichedQuestionGraph(useSubjs, getSeniorCatalogTree(useSubjs));
      return reply({ ok: true, subjects: useSubjs, graph });
    }

    if (path === '/api/v1/art-sprint/strategy/preview' && request.method === 'POST') {
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      if (assignedScene?.lockedStage === 'junior') {
        return reply({error:'use_dynamic_plan',message:'请在动态提分计划填写中考总分与时间预算。'}, 409);
      }
      const studyMode = assignedScene?.lockedStage ? assignedScene.studyMode : body.studyMode === 'part_time' ? 'part_time' : 'full_time';
      const { comboSubjects, activeSubjects } = resolveComboSubjects(
        body.subjectCombo || '政史地',
        body.selectedSubjects || null
      );
      const poolSubjects = studyMode === 'full_time' ? comboSubjects : activeSubjects;
      const nodeMastery = safeParseJsonObj(body.nodeMastery);
      const effectiveStudyDays = Math.max(
        1,
        Math.trunc(Number(body.effectiveStudyDays || (studyMode === 'part_time' ? 32 : 142)))
      );
      const strategyTable = buildSubjectScoreStrategyTable({
        baselineTotalScore: Number(body.baselineTotalScore ?? 320),
        targetTotalScore: Number(body.targetTotalScore ?? 400),
        comboSubjects,
        selectedSubjects: activeSubjects,
        studyMode,
        effectiveStudyDays,
        offlineLessonTotal: studyMode === 'full_time' ? Number(body.offlineLessonTotal || 0) : 0,
        subjectBaselines: body.subjectBaselines || null,
        customSubjectTargets: body.customSubjectTargets || null,
        customLessonsBySubject: body.customLessonsBySubject || null,
        studentQuestionStarts: body.studentQuestionStarts || null,
        studentQuestionTargetOverrides: body.studentQuestionTargetOverrides || null,
        catalogTree: getSeniorCatalogTree(poolSubjects),
        nodeMastery
      });
      return reply({
        ok: true,
        subjectBaselines: strategyTable.subjectBaselines,
        questionDiagnosis: strategyTable.questionDiagnosis || null,
        strategyTable
      });
    }

    if (path === '/api/v1/art-sprint/plan/create' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      if (ownStudentId && await hasLockedStudentCalendar(env.DB,ownStudentId)) {
        return reply({error:'plan_calendar_locked',message:'已保存的课次日历和目标由教务审核调整。'},403);
      }
      if (assignedScene?.lockedStage === 'junior') {
        return reply({error:'use_dynamic_plan',message:'请在动态提分计划保存中考冲刺时间表。'}, 409);
      }
      if (assignedScene?.sceneMode === 'weekend_burst') {
        return reply({error:'scene_not_allowed',message:'请在绑定科目的单科爆破工作台安排本次课程。'}, 403);
      }
      if (assignedScene?.lockedStage) enforceSceneScope(assignedScene,body.stage);
      const preset = body.presetKey && ART_DEMO_PRESETS[body.presetKey] ? ART_DEMO_PRESETS[body.presetKey] : null;

      const displayName = String(body.displayName || preset?.displayName || '艺考冲刺体验学员').trim().slice(0, 48);
      const lockedFullTime = assignedScene?.sceneMode === 'full_time';
      const studyMode = lockedFullTime ? 'full_time' : (body.studyMode || preset?.studyMode) === 'part_time' ? 'part_time' : 'full_time';
      const { subjectCombo, comboSubjects, activeSubjects } = resolveComboSubjects(
        body.subjectCombo || preset?.subjectCombo || '政史地',
        body.selectedSubjects ?? preset?.selectedSubjects ?? null
      );
      const poolSubjects = studyMode === 'full_time' ? comboSubjects : activeSubjects;
      const daysPerWeek = lockedFullTime ? 6 : Number(body.daysPerWeek ?? preset?.daysPerWeek ?? (studyMode === 'full_time' ? 6 : 4));
      const weekdays = Array.isArray(body.weekdays) ? body.weekdays : null;
      const mondayRestEnabled = lockedFullTime ? true : body.mondayRestEnabled !== undefined
        ? Boolean(body.mondayRestEnabled)
        : (preset?.mondayRestEnabled !== undefined ? Boolean(preset.mondayRestEnabled) : studyMode === 'full_time');

      const rawSubjectBaselines = safeParseJsonObj(body.subjectBaselines);
      const rawCustomTargets = safeParseJsonObj(body.customSubjectTargets);
      const rawCustomLessons = safeParseJsonObj(body.customLessonsBySubject);
      const rawQuestionStarts = safeParseJsonObj(body.studentQuestionStarts);
      const rawQuestionOverrides = safeParseJsonObj(body.studentQuestionTargetOverrides);

      const normBase = normalizeSubjectBaselines(
        Object.keys(rawSubjectBaselines).length ? rawSubjectBaselines : null,
        Number(body.baselineTotalScore ?? preset?.baselineTotalScore ?? 320),
        poolSubjects
      );
      const effectiveBaselineInput = normBase.isCustom
        ? normBase.totalBaselineScore
        : Number(body.baselineTotalScore ?? preset?.baselineTotalScore ?? 320);

      const tierConfig = classifyArtBaselineTier(effectiveBaselineInput);
      const rawTarget = Number(body.targetTotalScore ?? preset?.targetTotalScore ?? Math.min(680, Math.round(tierConfig.baselineTotalScore + 80)));
      const initialTargetScore = Math.max(Math.round(tierConfig.baselineTotalScore + 10), Math.min(750, Math.round(rawTarget)));

      const offlineLessonInput = studyMode === 'full_time'
        ? Math.max(0, Math.min(ownStudentId ? 200 : 450, Math.trunc(Number(body.offlineLessonTotal ?? preset?.offlineLessonTotal ?? 0))))
        : 0;

      const calendar = buildArtSprintCalendar({
        studyMode,
        startDate: String(body.startDate ?? preset?.startDate ?? '').trim(),
        endDate: String(body.endDate ?? preset?.endDate ?? '').trim(),
        totalPlannedDays: Number(body.totalPlannedDays ?? preset?.totalPlannedDays ?? 0),
        comboSubjects,
        selectedSubjects: activeSubjects,
        daysPerWeek,
        weekdays,
        mondayRestEnabled
      });

      const nodeMastery = safeParseJsonObj(body.nodeMastery);
      const catalogTree = getSeniorCatalogTree(poolSubjects);

      // 1. 先由《目标分数逆向拆解与高考试卷拿分策略汇总表》+【两层题号级引擎】精准算出各科目标、学时权重、面授节数及必过关模块
      let strategyTable = buildSubjectScoreStrategyTable({
        baselineTotalScore: effectiveBaselineInput,
        targetTotalScore: initialTargetScore,
        comboSubjects,
        selectedSubjects: activeSubjects,
        studyMode,
        effectiveStudyDays: calendar.studyDayCount,
        offlineLessonTotal: offlineLessonInput,
        subjectBaselines: normBase.subjectBaselines,
        customSubjectTargets: Object.keys(rawCustomTargets).length ? rawCustomTargets : null,
        customLessonsBySubject: Object.keys(rawCustomLessons).length ? rawCustomLessons : null,
        studentQuestionStarts: Object.keys(rawQuestionStarts).length ? rawQuestionStarts : null,
        studentQuestionTargetOverrides: Object.keys(rawQuestionOverrides).length ? rawQuestionOverrides : null,
        catalogTree,
        nodeMastery
      });

      const targetTotalScore = Math.max(
        Math.round(strategyTable.totals.baselineTotal + 10),
        Math.min(750, Math.round(strategyTable.totals.targetTotal || initialTargetScore))
      );
      if (ownStudentId && (await readLockedTargetScore(env.DB,ownStudentId) ?? 0) > targetTotalScore) {
        return reply({error:'target_locked',message:'已锁定的总目标须由教务审核调整。'},403);
      }

      // 2. 用汇总表权重反推日历主攻科排期与 1 对 1 课次排班（严禁平均分摊）
      applyStrategyWeightsToCalendar(calendar.days, strategyTable, studyMode);

      const lessonStats = scheduleOfflineLessons(calendar.days, {
        offlineLessonTotal: strategyTable.totals.offlineLessons,
        comboSubjects: poolSubjects,
        baselineTier: tierConfig.tier,
        customLessonsBySubject: strategyTable.lessonsBySubject
      });

      // 若极端情况总课次被单日上限微调，回写同步 strategyTable 以保持总表绝对守恒
      if (lessonStats.scheduledTotal !== strategyTable.totals.offlineLessons) {
        strategyTable = buildSubjectScoreStrategyTable({
          baselineTotalScore: strategyTable.totals.baselineTotal,
          targetTotalScore,
          comboSubjects,
          selectedSubjects: activeSubjects,
          studyMode,
          effectiveStudyDays: calendar.studyDayCount,
          offlineLessonTotal: lessonStats.scheduledTotal,
          subjectBaselines: strategyTable.subjectBaselines,
          customSubjectTargets: strategyTable.targetMap,
          customLessonsBySubject: lessonStats.lessonsBySubject,
          studentQuestionStarts: Object.keys(rawQuestionStarts).length ? rawQuestionStarts : null,
          studentQuestionTargetOverrides: Object.keys(rawQuestionOverrides).length ? rawQuestionOverrides : null,
          catalogTree,
          nodeMastery
        });
      }

      const qDiag = strategyTable.questionDiagnosis || null;
      const effectiveNodeMastery = (qDiag && (qDiag.hasDetailedStart || qDiag.hasPersonalTargetOverrides))
        ? {
          chapters: { ...(qDiag.derivedNodeMastery?.chapters || {}), ...(nodeMastery?.chapters || {}) },
          nodes: { ...(nodeMastery?.nodes || {}) }
        }
        : nodeMastery;

      const dynamicMix = computeDynamicDifficultyMix(tierConfig.baselineTotalScore, targetTotalScore);
      const effectiveTierConfig = { ...tierConfig, mix: dynamicMix };
      const masteryStrategy = buildExamStrategyFromMastery({
        comboSubjects: poolSubjects,
        nodeMastery: effectiveNodeMastery,
        baselineTier: tierConfig.tier,
        targetTotalScore,
        subjectTargetMap: strategyTable.targetMap
      });
      const serializedStrategy = serializeExamStrategy(masteryStrategy);

      const pools = await loadQuestionPoolsForSubjects(env.DB, poolSubjects);
      const scheduledDays = assignQuestionsToCalendar(calendar.days, pools, {
        tierConfig: effectiveTierConfig,
        studyMode,
        masteryStrategy,
        strategyTable
      });
      const workloadBudget = computeHardWorkloadBudget({
        baselineTotalScore: strategyTable.totals.baselineTotal,
        targetTotalScore,
        tierConfig: effectiveTierConfig,
        comboSubjects: poolSubjects,
        calendarDays: scheduledDays,
        offlineLessonTotal: lessonStats.scheduledTotal,
        lessonsBySubject: lessonStats.lessonsBySubject,
        strategyTable,
        subjectBaselines: strategyTable.subjectBaselines
      });
      if (qDiag) {
        workloadBudget.questionDiagnosis = qDiag;
        workloadBudget.studentQuestionStarts = rawQuestionStarts;
        workloadBudget.studentQuestionTargetOverrides = rawQuestionOverrides;
      }

      const profileId = `art_prof_${crypto.randomUUID().slice(0, 12)}`;
      const ownerId = ownStudentId || ((optRole && String(body.studentId || '').trim())
        ? String(body.studentId).trim().slice(0, 64)
        : String(body.guestId || 'guest_demo').trim().slice(0, 64));
      const isDemo = preset ? 1 : 0;
      const { projectedLow, projectedHigh } = computeProjectedScoreRange({
        baselineTotalScore: strategyTable.totals.baselineTotal,
        currentTargetScore: targetTotalScore,
        progressPct: 0,
        avgAccuracy: null,
        studyMode,
        effectiveStudyDays: calendar.studyDayCount,
        offlineLessonTotal: lessonStats.scheduledTotal
      });
      const planSummary = {
        ...(assignedScene?.lockedStage ? { stage:assignedScene.lockedStage,learnerCategory:assignedScene.learnerCategory } : {}),
        tierLabel: tierConfig.label,
        strategyTip: tierConfig.strategyTip,
        studyDayCount: calendar.studyDayCount,
        mockDayCount: calendar.mockDayCount,
        restDayCount: calendar.restDayCount || 0,
        offlineLessonTotal: lessonStats.scheduledTotal,
        totalQuestionsPlanned: workloadBudget.totalQuestionsPlanned,
        totalRecitationPlanned: workloadBudget.totalRecitationPlanned,
        avgSaturationPct: workloadBudget.avgSaturationPct,
        presetKey: preset?.presetKey || ''
      };

      await env.DB.prepare(
        `INSERT INTO art_student_profiles (
          profile_id, student_id, display_name, is_demo, province, subject_combo,
          baseline_total_score, baseline_tier, subject_baselines_json,
          target_total_score, current_target_score, projected_score_low, projected_score_high,
          study_mode, start_date, end_date, total_planned_days, extended_days,
          selected_subjects_json, days_per_week, difficulty_mix_json,
          progress_pct, phase_mode, skipped_nodes_json, plan_summary_json,
          offline_lesson_total, offline_lesson_hours_each, net_study_hours_per_day, monday_rest_enabled,
          workload_budget_json, node_mastery_json, exam_strategy_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, 0.0, 'curriculum_sprint', '[]', ?, ?, 2.0, 10.5, ?, ?, ?, ?)`
      ).bind(
        profileId,
        ownerId,
        displayName,
        isDemo,
        String(body.province || '全国通用').trim().slice(0, 24),
        subjectCombo,
        strategyTable.totals.baselineTotal,
        tierConfig.tier,
        JSON.stringify(strategyTable.subjectBaselines || {}),
        targetTotalScore,
        targetTotalScore,
        projectedLow,
        projectedHigh,
        studyMode,
        calendar.startDate,
        calendar.endDate,
        calendar.totalPlannedDays,
        JSON.stringify(poolSubjects),
        calendar.daysPerWeek || daysPerWeek,
        JSON.stringify(dynamicMix),
        JSON.stringify(planSummary),
        lessonStats.scheduledTotal,
        mondayRestEnabled ? 1 : 0,
        JSON.stringify(workloadBudget),
        JSON.stringify(nodeMastery),
        JSON.stringify(serializedStrategy)
      ).run();

      const taskStmts = scheduledDays.map(d =>
        env.DB.prepare(
          `INSERT INTO art_daily_tasks (
            task_id, profile_id, day_index, task_date, task_kind,
            subject_keys_json, planned_nodes_json, question_ids_json, core_mother_q_ids_json,
            status, total_questions, offline_lessons_json, daily_schedule_json, saturation_pct, day_focus_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?)`
        ).bind(
          `art_t_${profileId.slice(-8)}_d${d.dayIndex}`,
          profileId,
          d.dayIndex,
          d.taskDate,
          d.taskKind,
          JSON.stringify(d.subjectKeys || []),
          JSON.stringify(d.plannedNodes || []),
          JSON.stringify(d.questionIds || []),
          JSON.stringify(d.coreMotherQIds || []),
          Number(d.totalQuestions || 0),
          JSON.stringify(d.offlineLessons || []),
          JSON.stringify(d.dailySchedule || []),
          Number(d.saturationPct ?? 92.0),
          JSON.stringify(d.dayFocus || {})
        )
      );
      for (let i = 0; i < taskStmts.length; i += 35) {
        await env.DB.batch(taskStmts.slice(i, i + 35));
      }

      const [profRow, tasksRes] = await Promise.all([
        env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first(),
        env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE profile_id = ? ORDER BY day_index ASC`).bind(profileId).all()
      ]);
      // 初始化当日双轨背诵清单（含样例昨日待核验项）
      await getOrSeedDailyRecitation(env.DB, { profile: profRow }).catch(() => null);

      let rawTaskRows = tasksRes?.results || [];
      let tasks = rawTaskRows.map(formatArtTaskRow);
      const lightSummary = await syncProfileLightTable(env.DB, {
        profileRow: profRow,
        tasks,
        preserveCleared: false
      }).catch(() => null);

      let firstStudyRaw = rawTaskRows.find(r => (r.task_kind || 'study') === 'study') || rawTaskRows[0] || null;
      let lessonNodeTags = { bySubject: {}, bySlotId: {}, targetNodeIdsBySubject: {}, targetNodeIds: [] };
      if (firstStudyRaw) {
        const syncRes = await syncTaskQuestionsToTargetNodes(env.DB, {
          profileRow: profRow,
          taskRow: firstStudyRaw,
          forceRefresh: true
        }).catch(() => null);
        if (syncRes?.taskRow) {
          firstStudyRaw = syncRes.taskRow;
          rawTaskRows = rawTaskRows.map(r => (r.task_id === firstStudyRaw.task_id ? firstStudyRaw : r));
          tasks = rawTaskRows.map(formatArtTaskRow);
        }
        lessonNodeTags = syncRes?.lessonNodeTags || await getLessonNodeTagsForTask(env.DB, { profileRow: profRow, taskRow: firstStudyRaw }).catch(() => lessonNodeTags);
      }

      const firstStudy = tasks.find(t => t.taskKind === 'study') || tasks[0] || null;
      const firstDayQuestions = firstStudy
        ? await hydrateTaskQuestions(env.DB, firstStudy.questionIds, firstStudy.coreMotherQIds)
        : [];
      const catalogProgress = computeCatalogProgress({
        comboSubjects: poolSubjects,
        nodeMastery,
        baselineTier: tierConfig.tier,
        targetTotalScore,
        tasks,
        passedRecitationNodeIds: []
      });
      const lessonInventory = computeLessonInventory(tasks, poolSubjects);

      return reply({
        ok: true,
        profile: formatArtProfileRow(profRow),
        tasks,
        firstDayTask: firstStudy,
        firstDayQuestions,
        lessonNodeTags,
        catalogProgress,
        lessonInventory,
        lightSummary
      });
    }

    if (path === '/api/v1/art-sprint/profile' && request.method === 'GET') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const profileId = String(url.searchParams.get('profileId') || '').trim();
      const ownerId = ownStudentId || String(url.searchParams.get('studentId') || url.searchParams.get('guestId') || '').trim();

      let profRow = null;
      if (profileId) {
        profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
      } else if (ownerId) {
        profRow = await env.DB.prepare(
          `SELECT * FROM art_student_profiles WHERE student_id = ? AND substr(profile_id,1,6) <> 'recit_'
             ORDER BY is_demo ASC, created_at DESC, rowid DESC LIMIT 1`
        ).bind(ownerId).first();
      }

      const recentRes = ownerId
        ? await env.DB.prepare(
          `SELECT profile_id, display_name, baseline_total_score, baseline_tier, current_target_score, study_mode, progress_pct, created_at
           FROM art_student_profiles WHERE student_id = ? AND substr(profile_id,1,6) <> 'recit_'
           ORDER BY created_at DESC, rowid DESC LIMIT 8`
        ).bind(ownerId).all()
        : { results: [] };

      if (!profRow) {
        return reply({ ok: true, profile: null, tasks: [], recentProfiles: recentRes?.results || [], catalogProgress: null, lessonInventory: null, lightSummary: null });
      }
      const [tasksRes, catalogProgress] = await Promise.all([
        env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE profile_id = ? ORDER BY day_index ASC`).bind(profRow.profile_id).all(),
        computeLiveCatalogProgress(env.DB, profRow)
      ]);
      const tasks = (tasksRes?.results || []).map(formatArtTaskRow);
      const formattedProf = formatArtProfileRow(profRow);
      const lessonInventory = computeLessonInventory(tasks, formattedProf.selectedSubjects);
      const lightSummary = await getProfileLightSummary(env.DB, profRow, { tasks, ensureInit: true }).catch(() => null);

      return reply({
        ok: true,
        profile: formattedProf,
        tasks,
        recentProfiles: recentRes?.results || [],
        catalogProgress,
        lessonInventory,
        lightSummary
      });
    }

    if (path === '/api/v1/art-sprint/task-detail' && request.method === 'GET') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const taskId = String(url.searchParams.get('taskId') || '').trim();
      const profileId = String(url.searchParams.get('profileId') || '').trim();
      const dayIndex = Number(url.searchParams.get('dayIndex') || 0);

      let taskRow = null;
      if (taskId) {
        taskRow = await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskId).first();
      } else if (profileId && dayIndex > 0) {
        taskRow = await env.DB.prepare(
          `SELECT * FROM art_daily_tasks WHERE profile_id = ? AND day_index = ?`
        ).bind(profileId, dayIndex).first();
      }
      if (!taskRow) return reply({ error: 'task_not_found', message: '未找到指定任务单。' }, 404);

      const profRow = await env.DB.prepare(
        `SELECT * FROM art_student_profiles WHERE profile_id = ?`
      ).bind(taskRow.profile_id).first();
      const syncRes = await syncTaskQuestionsToTargetNodes(env.DB, { profileRow: profRow, taskRow }).catch(() => null);
      const effectiveTaskRow = syncRes?.taskRow || taskRow;
      const formattedTask = formatArtTaskRow(effectiveTaskRow);
      const [bankQuestions, lessonNodeTags] = await Promise.all([
        hydrateTaskQuestions(env.DB, formattedTask.questionIds, formattedTask.coreMotherQIds),
        syncRes?.lessonNodeTags
          ? Promise.resolve(syncRes.lessonNodeTags)
          : getLessonNodeTagsForTask(env.DB, { profileRow: profRow, taskRow: effectiveTaskRow }).catch(() => ({ bySubject: {}, bySlotId: {}, targetNodeIdsBySubject: {}, targetNodeIds: [] }))
      ]);
      const customQs = Array.isArray(formattedTask.taskPacket?.customQuestions)
        ? formattedTask.taskPacket.customQuestions
        : [];
      const questions = [...bankQuestions, ...customQs];
      const viewedStudyLog = (formattedTask.taskPacket?.viewedStudyLog && typeof formattedTask.taskPacket.viewedStudyLog === 'object')
        ? formattedTask.taskPacket.viewedStudyLog
        : {};

      return reply({
        ok: true,
        profile: formatArtProfileRow(profRow),
        task: formattedTask,
        questions,
        viewedStudyQIds: Object.keys(viewedStudyLog),
        lessonNodeTags
      });
    }

    if (path === '/api/v1/art-sprint/tasks/mark-printed' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, 16 * 1024);
      const taskId = String(body.taskId || '').trim();
      if (!taskId) return reply({ error: 'missing_task_id' }, 400);

      await env.DB.prepare(
        `UPDATE art_daily_tasks
         SET printed_at = COALESCE(printed_at, datetime('now')),
             status = CASE WHEN status = 'pending' THEN 'printed' ELSE status END,
             updated_at = datetime('now')
         WHERE task_id = ?`
      ).bind(taskId).run();
      const row = await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskId).first();
      if (!row) return reply({ error: 'task_not_found' }, 404);
      return reply({ ok: true, task: formatArtTaskRow(row) });
    }

    if (path === '/api/v1/art-sprint/tasks/grade' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      const taskId = String(body.taskId || '').trim();
      if (!taskId) return reply({ error: 'missing_task_id' }, 400);

      const taskRow = await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskId).first();
      if (!taskRow) return reply({ error: 'task_not_found' }, 404);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(taskRow.profile_id).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);

      const questionIds = safeParseJsonArray(taskRow.question_ids_json);
      const coreMotherQIds = safeParseJsonArray(taskRow.core_mother_q_ids_json);
      if (!questionIds.length) {
        return reply({ error: 'empty_task', message: '本次任务没有题目，无需回填，未计入成绩。' }, 400);
      }
      // All-correct forms have no wrong IDs, so also compare the rendered paper.
      if (body.questionIds !== undefined && JSON.stringify(body.questionIds) !== JSON.stringify(questionIds)) {
        return reply({ error: 'task_grade_conflict', message: '该任务的题单已更新，请刷新后重新核对。' }, 409);
      }
      if (!Array.isArray(body.wrongQIds) || body.wrongQIds.some(id => !questionIds.includes(id))) {
        return reply({ error: 'invalid_wrong_ids', message: '请核对本次题单和错题编号。' }, 400);
      }
      const wrongQIds = [...new Set(body.wrongQIds)];
      const sameGrade = row => row?.graded_at && JSON.stringify(safeParseJsonArray(row.wrong_q_ids_json).sort()) ===
        JSON.stringify([...wrongQIds].sort());
      const conflict = () => reply({ error: 'task_grade_conflict', message: '该任务已经回填或题单已更新，请刷新后核对。' }, 409);
      if (taskRow.graded_at && !sameGrade(taskRow)) return conflict();

      const grading = evaluateDailyGrading({
        questionIds,
        coreMotherQIds,
        wrongQIds,
        currentTargetScore: profRow.current_target_score,
        baselineTotalScore: profRow.baseline_total_score
      });

      let remedyPack = {};
      const wrongQuestions = grading.wrongQIds.length
        ? await hydrateTaskQuestions(env.DB, grading.wrongQIds, coreMotherQIds)
        : [];
      const prepStatus = wrongQuestions.length ? 'pending_lecture' : 'none';

      let write;
      if (grading.redLightTriggered) {
        remedyPack = await buildRemedyPack(env.DB, { wrongQuestions, profile: profRow });
        write = await env.DB.prepare(
          `UPDATE art_daily_tasks
           SET status = 'red_light_pending',
               wrong_q_ids_json = ?,
               accuracy_rate = ?,
               red_light_triggered = 1,
               red_light_reason = ?,
               red_light_choice = 'none',
               remedy_pack_json = ?,
               teacher_prep_status = ?,
               graded_at = datetime('now'),
               updated_at = datetime('now')
           WHERE task_id = ? AND graded_at IS NULL AND question_ids_json = ?`
        ).bind(
          JSON.stringify(grading.wrongQIds),
          grading.accuracyRate,
          grading.redLightReason,
          JSON.stringify(remedyPack),
          prepStatus,
          taskId, taskRow.question_ids_json
        ).run();
      } else {
        write = await env.DB.prepare(
          `UPDATE art_daily_tasks
           SET status = 'graded',
               wrong_q_ids_json = ?,
               accuracy_rate = ?,
               red_light_triggered = 0,
               red_light_reason = '',
               red_light_choice = 'passed',
               remedy_pack_json = '{}',
               teacher_prep_status = ?,
               graded_at = datetime('now'),
               updated_at = datetime('now')
           WHERE task_id = ? AND graded_at IS NULL AND question_ids_json = ?`
        ).bind(
          JSON.stringify(grading.wrongQIds),
          grading.accuracyRate,
          prepStatus,
          taskId, taskRow.question_ids_json
        ).run();

      }

      if (!write.meta?.changes) {
        const latest = await env.DB.prepare('SELECT * FROM art_daily_tasks WHERE task_id=?').bind(taskId).first();
        if (!sameGrade(latest) || latest.question_ids_json !== taskRow.question_ids_json) return conflict();
        remedyPack = JSON.parse(latest.remedy_pack_json || '{}');
      } else {
        if (!grading.redLightTriggered) await recalculateProfileMetrics(env.DB, profRow.profile_id);
        if (wrongQuestions.length) {
          await deriveErrorRecitationForWrongQuestions(env.DB, {
            profileId: profRow.profile_id,
            wrongQuestions
          }).catch(() => {});
        }
      }

      const [updatedProf, updatedTask, catalogProgress] = await Promise.all([
        env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profRow.profile_id).first(),
        env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskId).first(),
        computeLiveCatalogProgress(env.DB, profRow.profile_id)
      ]);
      const fmtProf = formatArtProfileRow(updatedProf);
      if (wrongQuestions.length && body.syncWrongBook === true) {
        await syncScenePracticeWrongs(env.DB, { profileRow: updatedProf, taskRow: updatedTask, wrongQuestions });
      }
      const lightSummary = !grading.redLightTriggered
        ? await syncProfileLightTable(env.DB, { profileRow: updatedProf, preserveCleared: true }).catch(() => null)
        : await getProfileLightSummary(env.DB, updatedProf, { ensureInit: true }).catch(() => null);

      return reply({
        ok: true,
        grading,
        light: grading.light,
        remediationRequired: grading.remediationRequired,
        redLightTriggered: grading.redLightTriggered,
        remedyPack,
        optionA: grading.optionA,
        optionB: grading.optionB,
        profile: fmtProf,
        task: formatArtTaskRow(updatedTask),
        catalogProgress,
        lightSummary
      });
    }

    if (path === '/api/v1/art-sprint/tasks/red-light-decision' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, 16 * 1024);
      const taskId = String(body.taskId || '').trim();
      const choice = body.choice === 'lower_target' ? 'lower_target' : (body.choice === 'extend_days' ? 'extend_days' : '');
      if (ownStudentId && choice === 'lower_target') return reply({error:'target_locked',message:'降低已锁定的目标须由教务处理。'},403);
      if (!taskId || !choice) {
        return reply({ error: 'invalid_decision_params', message: '缺少 taskId 或合法的调节选项（extend_days / lower_target）。' }, 400);
      }

      const taskRow = await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskId).first();
      if (!taskRow) return reply({ error: 'task_not_found' }, 404);
      if (taskRow.red_light_choice === 'extend_days' || taskRow.red_light_choice === 'lower_target') {
        return reply({ error: 'decision_already_applied', message: '该红灯任务已执行过调节决策，避免重复顺延或降分。' }, 409);
      }
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(taskRow.profile_id).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);

      let progressAdjustment;
      if (!Number(taskRow.red_light_triggered)) {
        const paceAllowed = body.trigger === 'progress' && optRole && !profRow.is_demo && profRow.study_mode === 'full_time'
          && (optRole === 'admin' || artIdentity?.studentId === profRow.student_id)
          && ['study','remedy'].includes(taskRow.task_kind) && taskRow.task_date <= defaultTodayShanghaiIso();
        if (!paceAllowed) return reply({ error: 'red_light_not_active', message: '当前任务暂无可执行的红灯调节。' }, 400);

        const progress = await computeOverallCombatProgress(env.DB, { profileRow: profRow });
        const warning = progress.warningSummary;
        if (!warning?.hasWarning) return reply({ error: 'warning_resolved', message: '当前进度已更新，暂无需要调节的预警。' }, 409);
        const currentTarget = Number(profRow.current_target_score);
        const baseline = Number(profRow.baseline_total_score);
        const targetScore = Math.max(Math.min(currentTarget, baseline + 5), currentTarget - Number(warning.totalScoreDropLow));
        if (choice === 'lower_target' && targetScore >= currentTarget) {
          return reply({ error: 'target_floor', message: '当前已达到可调目标下限，可选择顺延排期。' }, 409);
        }
        const weakSubjects = warning.warnings.map(item => item.subjectKey);
        let remedyPack;
        if (choice === 'extend_days') {
          const { results: weak } = await env.DB.prepare(
            `SELECT node_id, node_title, subject_key FROM art_node_light_table WHERE profile_id = ?
              AND current_light = 'red' AND locked_gray = 0 AND subject_key IN (SELECT value FROM json_each(?))
              ORDER BY planned_date ASC, sort_order LIMIT 12`
          ).bind(profRow.profile_id, JSON.stringify(weakSubjects)).all();
          const { results: examples } = await env.DB.prepare(
            `SELECT q_id FROM question_bank WHERE stage = 'senior'
              AND manual_node_id IN (SELECT value FROM json_each(?))
              AND review_status IN ('approved','verified')
              ORDER BY q_id LIMIT 36`
          ).bind(JSON.stringify(weak.map(row => row.node_id))).all();
          remedyPack = { weakSubjects, weakNodes: weak.map(row => ({
            nodeId: row.node_id, nodeTitle: row.node_title, subjectKey: row.subject_key
          })), remedyQuestionIds: examples.map(row => row.q_id) };
        }
        progressAdjustment = { deltaDays: 7, targetScore, remedyPack };
      }

      const decisionRes = await applyRedLightDecisionInD1(env.DB, {
        profile: profRow,
        task: taskRow,
        choice,
        progressAdjustment
      });
      if (choice === 'lower_target' && optRole && !profRow.is_demo && profRow.student_id) {
        const targetScore = Number(decisionRes.profile.current_target_score);
        await applyTargetScoreTierLock(env.DB, {
          studentId: profRow.student_id, targetScore,
          targetScoreTier: [300,350,400,450,520].find(tier => tier >= targetScore) || 520,
          updateArtProfile: false
        });
      }
      const [tasksRes, updatedTaskRow] = await Promise.all([
        env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE profile_id = ? ORDER BY day_index ASC`).bind(profRow.profile_id).all(),
        env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskId).first()
      ]);
      const fmtTasks = (tasksRes?.results || []).map(formatArtTaskRow);
      const lightSummary = await syncProfileLightTable(env.DB, {
        profileRow: decisionRes.profile,
        tasks: fmtTasks,
        preserveCleared: true
      }).catch(() => null);

      return reply({
        ok: true,
        decision: decisionRes,
        profile: formatArtProfileRow(decisionRes.profile),
        tasks: fmtTasks,
        task: formatArtTaskRow(updatedTaskRow),
        lightSummary
      });
    }

    // ==================== 三步闭环：面授备课视图 & 讲后二次靶向消灯 ====================
    if (path === '/api/v1/art-sprint/teacher-prep' && request.method === 'GET') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const profileId = String(url.searchParams.get('profileId') || '').trim();
      if (!profileId) return reply({ error: 'missing_profile_id' }, 400);
      const prep = await getTeacherPrepQueue(env.DB, profileId);
      return reply({ ok: true, ...prep });
    }

    if (path === '/api/v1/art-sprint/teacher-prep/mark-lectured' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, 16 * 1024);
      const taskId = String(body.taskId || '').trim();
      if (!taskId) return reply({ error: 'missing_task_id' }, 400);
      const taskRow = await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskId).first();
      if (!taskRow) return reply({ error: 'task_not_found' }, 404);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(taskRow.profile_id).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);

      const res = await markTaskLecturedAndDispatchReclear(env.DB, {
        taskRow,
        profileRow: profRow,
        todayDate: String(body.todayDate || '').trim()
      });
      return reply({ ok: true, ...res });
    }

    if (path === '/api/v1/art-sprint/teacher-prep/grade-reclear' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      const taskId = String(body.taskId || '').trim();
      if (!taskId) return reply({ error: 'missing_task_id' }, 400);
      const taskRow = await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskId).first();
      if (!taskRow) return reply({ error: 'task_not_found' }, 404);

      const res = await gradeReclearTask(env.DB, {
        taskRow,
        wrongQIds: Array.isArray(body.wrongQIds) ? body.wrongQIds : []
      });
      const fmtProf = formatArtProfileRow(res.profile);
      const catalogProgress = await computeLiveCatalogProgress(env.DB, res.profile);
      const lightSummary = res.passed
        ? await syncProfileLightTable(env.DB, { profileRow: res.profile, preserveCleared: true }).catch(() => null)
        : await getProfileLightSummary(env.DB, res.profile, { ensureInit: true }).catch(() => null);
      return reply({
        ok: true,
        passed: res.passed,
        wrongQIds: res.wrongQIds,
        task: res.task,
        profile: fmtProf,
        catalogProgress,
        lightSummary
      });
    }

    // ==================== 第二闭环：双轨背诵清单 + 划词加入明日背诵 + 次日逐项核验 ====================
    if (path === '/api/v1/art-sprint/recitation/assign' && request.method === 'POST') {
      if (!artIdentity || optRole !== 'admin') return reply({ error: 'admin_required' }, 403);
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      const studentId = String(body.studentId || '').trim();
      if (!studentId || !await env.DB.prepare('SELECT student_id FROM student_profiles WHERE student_id = ?').bind(studentId).first()) {
        return reply({ error: 'student_not_found' }, 404);
      }
      const account = await loadSceneAccount(env.DB, studentId);
      const assigned = await assignSceneRecitation(env.DB, {
        studentId, profileId: String(body.profileId || ''), itemId: String(body.itemId || ''), account
      });
      return reply({ ok: true, ...assigned });
    }

    if (path === '/api/v1/art-sprint/recitation/today' && request.method === 'GET') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const profileId = String(url.searchParams.get('profileId') || '').trim();
      const todayDate = String(url.searchParams.get('date') || '').trim();
      if (!profileId && !artIdentity) return reply({ error: 'missing_profile_id' }, 400);
      const profRow = profileId ? await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first()
        : await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE student_id = ? AND is_demo = 0
            ORDER BY (substr(profile_id,1,6) = 'recit_') ASC, updated_at DESC LIMIT 1`).bind(artIdentity.studentId).first();
      if (!profRow) return profileId ? reply({ error: 'profile_not_found' }, 404) : reply({ ok: true, profileId: null, items: [] });

      const data = await getOrSeedDailyRecitation(env.DB, { profile: profRow, todayDate });
      return reply({ ok: true, profileId: profRow.profile_id, ...data });
    }

    if (path === '/api/v1/art-sprint/recitation/highlight-add' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, 32 * 1024);
      let profileId = String(body.profileId || '').trim();
      const ownerId = (optRole && String(body.studentId || '').trim())
        ? String(body.studentId).trim()
        : String(body.guestId || 'guest_demo').trim();

      if (!profileId) {
        const latest = await env.DB.prepare(
          `SELECT profile_id FROM art_student_profiles WHERE student_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1`
        ).bind(ownerId).first().catch(() => null);
        if (latest?.profile_id) {
          profileId = latest.profile_id;
        } else {
          // 若用户尚未在艺考工作台建档而先在深度解析界面划词，自动建立默认体验档案承接明日背诵
          profileId = `art_prof_${crypto.randomUUID().slice(0, 12)}`;
          const today = defaultTodayShanghaiIso();
          await env.DB.prepare(
            `INSERT INTO art_student_profiles (
              profile_id, student_id, display_name, is_demo, subject_combo,
              baseline_total_score, baseline_tier, target_total_score, current_target_score,
              study_mode, start_date, end_date, total_planned_days
            ) VALUES (?, ?, '划词背诵默认学员', 0, '政史地', 350, '350', 420, 420, 'full_time', ?, '2027-05-31', 100)`
          ).bind(profileId, ownerId, today).run();
        }
      }

      try {
        const item = await addHighlightedRecitationItem(env.DB, {
          profileId,
          subjectKey: String(body.subjectKey || 'cn').trim(),
          selectedText: body.selectedText || '',
          sourceQId: body.sourceQId || '',
          title: body.title || '',
          todayDate: String(body.todayDate || '').trim()
        });
        return reply({ ok: true, profileId, item });
      } catch (err) {
        return reply({ error: 'invalid_highlight_item', message: err.message }, 400);
      }
    }

    if (path === '/api/v1/art-sprint/recitation/verify-item' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, 16 * 1024);
      if (Array.isArray(body.logIds) || body.selectAll) {
        return reply({ error: 'bulk_verify_forbidden', message: '次日核验严禁一键全选，必须逐条独立勾选【已过关 / 未过关】。' }, 400);
      }
      try {
        const res = await verifySingleRecitationItem(env.DB, {
          logId: String(body.logId || '').trim(),
          status: String(body.status || '').trim(),
          todayDate: String(body.todayDate || '').trim(),
          allowOverride: Boolean(body.allowOverride)
        });
        const catalogProgress = res?.updated?.profile_id
          ? await computeLiveCatalogProgress(env.DB, res.updated.profile_id)
          : null;
        const lightSummary = await syncRecitationVerificationLights(env.DB, res?.updated?.profile_id, String(body.status || ''));
        return reply({ ok: true, ...res, catalogProgress, lightSummary });
      } catch (err) {
        return reply({ error: 'verify_recitation_failed', message: err.message }, 400);
      }
    }

    // ==================== 首页总体作战进度与掉分预警指挥舱 + 昨日全任务闭环核验 + 专属错题死磕专区 ====================
    if (path === '/api/v1/art-sprint/overall-progress' && request.method === 'GET') {
      const todayDate = String(url.searchParams.get('date') || '').trim();
      const simulateLag = url.searchParams.get('simulateLag') !== '0';
      const profileId = String(url.searchParams.get('profileId') || '').trim();
      const ownerId = String(url.searchParams.get('studentId') || url.searchParams.get('guestId') || '').trim();

      if (!env.DB) {
        return reply({ ok: true, progress: buildBenchmarkOverallProgress({ simulateLag }), recentProfiles: [] });
      }
      await ensureD1Tables(env.DB);
      let profRow = null;
      if (profileId) {
        profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first().catch(() => null);
      } else if (ownerId) {
        profRow = await env.DB.prepare(
          `SELECT * FROM art_student_profiles WHERE student_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1`
        ).bind(ownerId).first().catch(() => null);
      }
      const listOwnerId = ownerId || profRow?.student_id || '';
      const recentRes = listOwnerId
        ? await env.DB.prepare(
            `SELECT profile_id, display_name, baseline_tier, baseline_total_score, current_target_score
             FROM art_student_profiles
             WHERE student_id = ?
             ORDER BY created_at DESC, rowid DESC LIMIT 10`
          ).bind(listOwnerId).all().catch(() => ({ results: [] }))
        : { results: [] };
      const recentProfiles = (recentRes?.results || []).map(r => ({
        profileId: r.profile_id,
        displayName: r.display_name || '艺考冲刺学员',
        baselineTier: r.baseline_tier || '',
        baselineTotalScore: Number(r.baseline_total_score || 0),
        targetTotalScore: Number(r.current_target_score || 0)
      }));
      const progress = await computeOverallCombatProgress(env.DB, { profileRow: profRow, todayDate });
      return reply({ ok: true, progress, recentProfiles });
    }

    if (path === '/api/v1/art-sprint/yesterday-hub' && request.method === 'GET') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const profileId = String(url.searchParams.get('profileId') || '').trim();
      if (!profileId) return reply({ error: 'missing_profile_id' }, 400);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);

      const hub = await getYesterdayFullVerifyHub(env.DB, {
        profileRow: profRow,
        activeTaskId: String(url.searchParams.get('activeTaskId') || '').trim(),
        todayDate: String(url.searchParams.get('date') || '').trim(),
        loadSample: url.searchParams.get('loadSample') === '1'
      });
      const wrongBook = await getWrongBookAndStubbornZone(env.DB, { profileRow: profRow });
      return reply({ ok: true, ...hub, wrongBook });
    }

    if (path === '/api/v1/art-sprint/yesterday-hub/verify-question' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, 16 * 1024);
      if (Array.isArray(body.qIds) || body.selectAll) {
        return reply({ error: 'bulk_verify_forbidden', message: '昨日刷题核验禁止一键全选，必须逐题独立勾选【做对 / 做错】！' }, 400);
      }
      const profileId = String(body.profileId || '').trim();
      const sourceTaskId = String(body.sourceTaskId || '').trim();
      const qId = String(body.qId || '').trim();
      const status = String(body.status || '').trim();
      if (!profileId || !sourceTaskId || !qId) return reply({ error: 'missing_params' }, 400);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);

      try {
        const res = await verifyYesterdayQuestionItem(env.DB, {
          profileRow: profRow,
          sourceTaskId,
          qId,
          status,
          todayTaskId: String(body.todayTaskId || '').trim(),
          todayDate: String(body.todayDate || '').trim()
        });
        const [hub, wrongBook] = await Promise.all([
          getYesterdayFullVerifyHub(env.DB, {
            profileRow: profRow,
            activeTaskId: String(body.todayTaskId || '').trim(),
            todayDate: String(body.todayDate || '').trim()
          }),
          getWrongBookAndStubbornZone(env.DB, { profileRow: profRow })
        ]);
        return reply({ ok: true, ...res, hub, wrongBook });
      } catch (err) {
        return reply({ error: 'verify_question_failed', message: err.message }, 400);
      }
    }

    if (path === '/api/v1/art-sprint/yesterday-hub/commit-handoff' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, 16 * 1024);
      const profileId = String(body.profileId || '').trim();
      if (!profileId) return reply({ error: 'missing_profile_id' }, 400);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);

      const sourceTaskRow = body.sourceTaskId
        ? await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(String(body.sourceTaskId)).first().catch(() => null)
        : null;
      const todayTaskRow = body.todayTaskId
        ? await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(String(body.todayTaskId)).first().catch(() => null)
        : null;

      const handoff = await applyNextStageHandoffInD1(env.DB, {
        profileRow: profRow,
        sourceTaskRow,
        todayTaskRow,
        todayDate: String(body.todayDate || '').trim()
      });
      const updatedTodayRow = handoff?.todayTaskId
        ? await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(handoff.todayTaskId).first().catch(() => null)
        : null;
      const lessonNodeTags = updatedTodayRow
        ? await getLessonNodeTagsForTask(env.DB, { profileRow: profRow, taskRow: updatedTodayRow }).catch(() => null)
        : null;
      const lightSummary = await getProfileLightSummary(env.DB, profRow, { ensureInit: true }).catch(() => null);
      return reply({
        ok: true,
        handoff,
        todayTask: updatedTodayRow ? formatArtTaskRow(updatedTodayRow) : null,
        lessonNodeTags,
        lightSummary
      });
    }

    if (path === '/api/v1/art-sprint/wrong-book' && request.method === 'GET') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const profileId = String(url.searchParams.get('profileId') || '').trim();
      if (!profileId) return reply({ error: 'missing_profile_id' }, 400);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);
      const subjectKey = (url.searchParams.get('subjectKey') || 'all').trim();
      checkMembershipScope(artMembership, 'art_culture', subjectKey);
      const wb = await getWrongBookAndStubbornZone(env.DB, {
        profileRow: profRow,
        subjectKey,
        status: String(url.searchParams.get('status') || 'all').trim()
      });
      return reply({ ok: true, ...wb });
    }

    if (path === '/api/v1/art-sprint/wrong-book/attempt' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, 16 * 1024);
      const profileId = String(body.profileId || '').trim();
      const wrongId = String(body.wrongId || '').trim();
      if (!profileId || !wrongId) return reply({ error: 'missing_params' }, 400);
      if (typeof body.origPassed !== 'boolean' || typeof body.variantPassed !== 'boolean' ||
          (body.isNextDayRetest !== undefined && typeof body.isNextDayRetest !== 'boolean')) {
        return reply({ error: 'invalid_attempt', message: '请分别确认原题和变式题的结果。' }, 400);
      }
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);
      try {
        const res = await submitStubbornPassAttempt(env.DB, {
          profileRow: profRow,
          wrongId,
          origPassed: Boolean(body.origPassed),
          variantPassed: Boolean(body.variantPassed),
          isNextDayRetest: Boolean(body.isNextDayRetest),
          eventId: body.eventId,
          teacherNote: body.teacherNote
        });
        const wrongBook = await getWrongBookAndStubbornZone(env.DB, { profileRow: profRow });
        return reply({ ok: true, ...res, wrongBook });
      } catch (err) {
        return reply({ error: 'stubborn_attempt_failed', message: err.message }, err.status || 400);
      }
    }

    if (path === '/api/v1/art-sprint/wrong-book/note' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, 16 * 1024);
      const res = await updateWrongBookTeacherNote(env.DB, {
        profileId: String(body.profileId || '').trim(),
        wrongId: String(body.wrongId || '').trim(),
        teacherNote: body.teacherNote || ''
      });
      return reply(res);
    }

    // ==================== 第三闭环：进度匹配阶段模考 + 诊断报告 + 100% 后市面/联考实战录入 ====================
    if (path === '/api/v1/art-sprint/mocks/list' && request.method === 'GET') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const profileId = String(url.searchParams.get('profileId') || '').trim();
      if (!profileId) return reply({ error: 'missing_profile_id' }, 400);
      const mocks = await listStageMocks(env.DB, profileId);
      return reply({ ok: true, mocks });
    }

    if (path === '/api/v1/art-sprint/mocks/generate' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, 16 * 1024);
      const profileId = String(body.profileId || '').trim();
      const taskId = String(body.taskId || '').trim();
      if (!profileId) return reply({ error: 'missing_profile_id' }, 400);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);
      let mockTask = taskId
        ? await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskId).first()
        : await env.DB.prepare(
          `SELECT * FROM art_daily_tasks WHERE profile_id = ? AND task_kind = 'mock_day' ORDER BY day_index ASC LIMIT 1`
        ).bind(profileId).first();
      if (!mockTask) {
        mockTask = { day_index: 999, task_date: defaultTodayShanghaiIso() };
      }

      const mockExam = await generateStageMockExam(env.DB, {
        profile: profRow,
        mockTask,
        subjectScope: String(body.subjectScope || 'all').trim()
      });
      return reply({ ok: true, mockExam });
    }

    if (path === '/api/v1/art-sprint/mocks/grade' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      const mockId = String(body.mockId || '').trim();
      if (!mockId) return reply({ error: 'missing_mock_id' }, 400);
      const mockRow = await env.DB.prepare(`SELECT * FROM art_mock_exams WHERE mock_id = ?`).bind(mockId).first();
      if (!mockRow) return reply({ error: 'mock_not_found' }, 404);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(mockRow.profile_id).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);

      const res = await gradeStageMockExam(env.DB, {
        mockRow,
        profile: profRow,
        grading: Array.isArray(body.grading) ? body.grading : []
      });
      if (body.updateLightTable === true) {
        const wrong = new Set((Array.isArray(body.grading) ? body.grading : []).filter(item => item?.correct === false).map(item => item.qId));
        const nodeIds = [...new Set(safeParseJsonArray(mockRow.questions_json)
          .filter(question => wrong.has(question.qId) && question.manualNodeId).map(question => question.manualNodeId))];
        if (nodeIds.length) await demoteNodesToRedInD1(env.DB, { profileRow: profRow, nodeIds, reasonLabel: '阶段模考错题复盘' });
      }
      return reply({
        ok: true,
        mockExam: res.mockExam,
        profile: formatArtProfileRow(res.profile)
      });
    }

    if (path === '/api/v1/art-sprint/mocks/external-record' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, 32 * 1024);
      const profileId = String(body.profileId || '').trim();
      if (!profileId) return reply({ error: 'missing_profile_id' }, 400);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);

      try {
        const res = await recordExternalMockPaper(env.DB, {
          profile: profRow,
          examTitle: String(body.examTitle || '市面模拟卷 / 校内联考实战').trim(),
          examDate: String(body.examDate || '').trim(),
          subjectScores: body.subjectScores || {},
          notes: body.notes || ''
        });
        return reply({
          ok: true,
          mockExam: res.mockExam,
          profile: formatArtProfileRow(res.profile)
        });
      } catch (err) {
        return reply({ error: 'external_mock_failed', message: err.message }, 400);
      }
    }

    // ==================== 4. 考点掌握度定级目录与执行中动态增减课次重排接口 ====================
    if (path === '/api/v1/art-sprint/catalog-tree' && request.method === 'GET') {
      const rawSubj = String(url.searchParams.get('subjects') || '').trim();
      const subjList = rawSubj
        ? rawSubj.split(',').map(s => s.trim()).filter(Boolean)
        : [];
      const subjects = getSeniorCatalogTree(subjList);
      return reply({ ok: true, subjects });
    }

    if (path === '/api/v1/art-sprint/mastery/save' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      const profileId = String(body.profileId || '').trim();
      if (!profileId) return reply({ error: 'missing_profile_id' }, 400);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);

      const res = await saveProfileNodeMastery(env.DB, {
        profileRow: profRow,
        nodeMastery: safeParseJsonObj(body.nodeMastery),
        reallocateFutureTasks: body.reallocateFutureTasks !== false,
        cutoffDate: String(body.cutoffDate || '').trim()
      });
      const freshProfRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first().catch(() => profRow);
      const lightSummary = await syncProfileLightTable(env.DB, {
        profileRow: freshProfRow || profRow,
        tasks: res.tasks || null,
        preserveCleared: true
      }).catch(() => null);
      return reply({ ok: true, ...res, lightSummary });
    }

    if (path === '/api/v1/art-sprint/lessons/inventory' && request.method === 'GET') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const profileId = String(url.searchParams.get('profileId') || '').trim();
      if (!profileId) return reply({ error: 'missing_profile_id' }, 400);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);
      const tasksRes = await env.DB.prepare(
        `SELECT * FROM art_daily_tasks WHERE profile_id = ? ORDER BY day_index ASC`
      ).bind(profileId).all();
      const selectedSubj = safeParseJsonArray(profRow.selected_subjects_json);
      const inventory = computeLessonInventory(
        tasksRes?.results || [],
        selectedSubj,
        String(url.searchParams.get('cutoffDate') || '').trim()
      );
      return reply({ ok: true, inventory });
    }

    if (path === '/api/v1/art-sprint/lessons/adjust' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, 32 * 1024);
      const profileId = String(body.profileId || '').trim();
      if (!profileId) return reply({ error: 'missing_profile_id' }, 400);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);

      try {
        const res = await adjustRemainingLessonsAndReschedule(env.DB, {
          profileRow: profRow,
          subjectDeltas: safeParseJsonObj(body.subjectDeltas),
          totalDelta: Number(body.totalDelta || 0),
          cutoffDate: String(body.cutoffDate || '').trim()
        });
        let freshProfRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first().catch(() => profRow);
        if (freshProfRow && res.lessonInventory?.subjects?.length) {
          const updatedLessonsBySubj = Object.fromEntries(res.lessonInventory.subjects.map(s => [s.subjectKey, Number(s.totalLessons || 0)]));
          const prevWb = safeParseJsonObj(freshProfRow.workload_budget_json);
          const prevStrat = prevWb?.strategyTable;
          if (prevStrat?.rows?.length) {
            const StudySel = safeParseJsonArray(freshProfRow.selected_subjects_json);
            const { comboSubjects: cbSubjs, activeSubjects: actSubjs } = resolveComboSubjects(freshProfRow.subject_combo, StudySel);
            const studyTaskCount = (res.tasks || []).filter(t => t.taskKind === 'study').length || prevWb.effectiveStudyDays || 142;
            const refreshedStrategy = buildSubjectScoreStrategyTable({
              baselineTotalScore: Number(freshProfRow.baseline_total_score || 320),
              targetTotalScore: Number(freshProfRow.current_target_score || 400),
              comboSubjects: cbSubjs,
              selectedSubjects: actSubjs,
              studyMode: freshProfRow.study_mode || 'full_time',
              effectiveStudyDays: studyTaskCount,
              offlineLessonTotal: Number(res.lessonInventory.totalLessons || freshProfRow.offline_lesson_total || 0),
              subjectBaselines: safeParseJsonObj(freshProfRow.subject_baselines_json),
              customSubjectTargets: prevStrat.targetMap || null,
              customLessonsBySubject: updatedLessonsBySubj,
              catalogTree: getSeniorCatalogTree(StudySel.length ? StudySel : cbSubjs),
              nodeMastery: safeParseJsonObj(freshProfRow.node_mastery_json)
            });
            prevWb.strategyTable = refreshedStrategy;
            prevWb.lessonsBySubject = updatedLessonsBySubj;
            await env.DB.prepare(`UPDATE art_student_profiles SET workload_budget_json = ? WHERE profile_id = ?`)
              .bind(JSON.stringify(prevWb), profileId).run().catch(() => {});
            freshProfRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first().catch(() => freshProfRow);
            if (res.profile) {
              res.profile = formatArtProfileRow(freshProfRow);
            }
          }
        }
        const lightSummary = await syncProfileLightTable(env.DB, {
          profileRow: freshProfRow || profRow,
          tasks: res.tasks || null,
          preserveCleared: true
        }).catch(() => null);
        return reply({ ok: true, ...res, lightSummary });
      } catch (err) {
        return reply({ error: 'lesson_adjust_failed', message: err.message }, 400);
      }
    }

    // ==================== 5. 今日完整实体任务包（查看/编辑/搜题）& 单日自定义排课 ====================
    if (path === '/api/v1/art-sprint/task-packet' && request.method === 'GET') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const taskId = String(url.searchParams.get('taskId') || '').trim();
      if (!taskId) return reply({ error: 'missing_task_id' }, 400);
      const taskRow = await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskId).first();
      if (!taskRow) return reply({ error: 'task_not_found' }, 404);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(taskRow.profile_id).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);

      const syncRes = await syncTaskQuestionsToTargetNodes(env.DB, { profileRow: profRow, taskRow }).catch(() => null);
      const packet = await buildOrLoadDailyTaskPacket(env.DB, { taskRow: syncRes?.taskRow || taskRow, profileRow: profRow });
      return reply({ ok: true, ...packet });
    }

    if (path === '/api/v1/art-sprint/task-packet/save' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      const taskId = String(body.taskId || '').trim();
      if (!taskId) return reply({ error: 'missing_task_id' }, 400);
      const taskRow = await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskId).first();
      if (!taskRow) return reply({ error: 'task_not_found' }, 404);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(taskRow.profile_id).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);

      const packet = await saveDailyTaskPacket(env.DB, { taskRow, profileRow: profRow, payload: body });
      const catalogProgress = await computeLiveCatalogProgress(env.DB, profRow);
      const lightSummary = await getProfileLightSummary(env.DB, profRow, { ensureInit: true }).catch(() => null);
      return reply({ ok: true, ...packet, catalogProgress, lightSummary });
    }

    if (path === '/api/v1/art-sprint/question-search' && request.method === 'GET') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const subjectKey = String(url.searchParams.get('subjectKey') || '').trim();
      const nodeId = String(url.searchParams.get('nodeId') || '').trim();
      checkScope('senior', subjectKey);
      const query = String(url.searchParams.get('q') || '').trim();
      const rawEx = String(url.searchParams.get('excludeIds') || '').trim();
      const excludeIds = rawEx ? rawEx.split(',').map(s => s.trim()).filter(Boolean) : [];
      const limit = Number(url.searchParams.get('limit') || 15);
      const items = await searchQuestionsForTaskEdit(env.DB, { subjectKey, nodeId, query, excludeIds, limit });
      return reply({ ok: true, items: artFoundationMembership(artMembership, artBand, subjectKey) ? items.filter(isArtFoundationQuestion) : items });
    }

    if (path === '/api/v1/art-sprint/task/update-day-schedule' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, 32 * 1024);
      const taskId = String(body.taskId || '').trim();
      if (!taskId) return reply({ error: 'missing_task_id' }, 400);
      const taskRow = await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskId).first();
      if (!taskRow) return reply({ error: 'task_not_found' }, 404);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(taskRow.profile_id).first();
      if (!profRow) return reply({ error: 'profile_not_found' }, 404);

      if (!Array.isArray(body.offlineLessons)) {
        return reply({ error: 'invalid_day_schedule', message: '请提交有效课表，原排课已保留。' }, 400);
      }
      const existingLessons = formatArtTaskRow(taskRow).offlineLessons;
      if (body.offlineLessons.length < existingLessons.length &&
          JSON.stringify(body.confirmedPreviousLessons) !== JSON.stringify(existingLessons)) {
        return reply({ error: 'lesson_removal_unconfirmed', message: '请刷新后再核对需要移除的原排课。' }, 409);
      }
      try {
        const res = await updateSingleDayScheduleAndTasks(env.DB, {
          taskRow,
          profileRow: profRow,
          lessonBusy: env.LESSON_BUSY,
          offlineLessons: body.offlineLessons,
          refreshQuestions: body.refreshQuestions !== false
        });
        const [freshProfRow, freshTaskRow] = await Promise.all([
          env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profRow.profile_id).first().catch(() => profRow),
          env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskId).first().catch(() => taskRow)
        ]);
        const lightSummary = await syncProfileLightTable(env.DB, {
          profileRow: freshProfRow || profRow,
          preserveCleared: true
        }).catch(() => null);
        const syncRes = await syncTaskQuestionsToTargetNodes(env.DB, {
          profileRow: freshProfRow || profRow,
          taskRow: freshTaskRow || taskRow,
          forceRefresh: body.refreshQuestions !== false
        }).catch(() => null);
        if (syncRes?.synced && syncRes.taskRow) {
          res.task = formatArtTaskRow(syncRes.taskRow);
          const bankHydrated = await hydrateTaskQuestions(env.DB, res.task.questionIds, res.task.coreMotherQIds);
          const savedPkt = safeParseJsonObj(syncRes.taskRow.task_packet_json);
          const customList = Array.isArray(savedPkt.customQuestions) ? savedPkt.customQuestions : [];
          res.questions = [...bankHydrated, ...customList];
        }
        const lessonNodeTags = syncRes?.lessonNodeTags || await getLessonNodeTagsForTask(env.DB, {
          profileRow: freshProfRow || profRow,
          taskRow: syncRes?.taskRow || freshTaskRow || taskRow
        }).catch(() => ({ bySubject: {}, bySlotId: {}, targetNodeIdsBySubject: {}, targetNodeIds: [] }));
        return reply({ ok: true, ...res, lightSummary, lessonNodeTags });
      } catch (err) {
        const issue = translateReservationError(err);
        return reply({ error: issue.code || 'update_day_schedule_failed', message: issue.message }, issue.status || 400);
      }
    }

    // ==================== 6. 【不会做？先学深度解析】零额度读取 D1 深度解析 + 查阅痕迹 + 微笔记收藏 ====================
    if (path === '/api/v1/art-sprint/question-study' && request.method === 'GET') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const qId = String(url.searchParams.get('qId') || '').trim();
      const taskId = String(url.searchParams.get('taskId') || '').trim();
      const profileId = String(url.searchParams.get('profileId') || '').trim();
      if (!qId) return reply({ error: 'missing_q_id' }, 400);
      if (!artMembership.premium && optRole !== 'teacher') {
        if (!canUseContentTrial(artIdentity, artMembership)) return qbankAccessRequired(artIdentity);
        const recitation = qId.startsWith('recit:');
        const row = recitation
          ? await env.DB.prepare(`SELECT subject_key FROM art_recitation_bank WHERE item_id=? AND
              (subject_key<>'en' OR (title NOT LIKE '%听力%' AND category NOT LIKE '%听力%' AND lower(prompt_text) NOT LIKE '%listening%'))`)
            .bind(qId.slice(6)).first()
          : await env.DB.prepare(`SELECT subject_key FROM question_bank q WHERE q.q_id=? AND q.stage='senior'
              AND ${QBANK_USABLE_SQL} AND q.review_status IN ('approved','verified')`).bind(qId).first();
        if (!row || !ART_FOUNDATION_SUBJECTS.includes(row.subject_key)) return reply({ error: 'question_study_not_found' }, 404);
        const trial = contentTrialFor(request, env, artIdentity, 'question_analysis');
        try {
          const result = await getQuestionFullDeepStudyAndTrackView(env.DB, { qId });
          if (!recitation) {
            const figure = (await loadArtFoundationProcessFigures(env.DB, [qId])).get(qId);
            if (figure) result.question.processFigure = figure;
          }
          await trial.check({ stage: 'art', subjectKey: row.subject_key, itemId: qId });
          return trial.wrap(reply({ ok: true, ...result }));
        } catch (error) {
          if (error.trialResponse) return error.trialResponse;
          throw error;
        }
      }
      if (scopedPlan && qId.startsWith('custom_')) checkScope('', '');
      if (artIdentity?.sessionAccount && ownStudentId && !qId.startsWith('custom_')) {
        const row = qId.startsWith('recit:')
          ? await env.DB.prepare(`SELECT subject_key, manual_node_id, 'senior' AS stage FROM art_recitation_bank
              WHERE item_id=? AND (subject_key<>'en' OR (title NOT LIKE '%听力%' AND category NOT LIKE '%听力%'
                AND lower(prompt_text) NOT LIKE '%listening%'))`).bind(qId.slice(6)).first()
          : await env.DB.prepare(`SELECT subject_key, manual_node_id, stage, difficulty, question_type FROM question_bank q
              WHERE q.q_id=? AND ${QBANK_USABLE_SQL} AND q.review_status IN ('approved', 'verified')`).bind(qId).first();
        if (row) checkScope(row.stage, row.subject_key);
        if (row && artFoundationMembership(artMembership, artBand, row.subject_key) && !isArtFoundationQuestion(row)) {
          return reply({ error: 'question_study_not_found' }, 404);
        }
        if (!row || !matchesLearnerScope(membershipScene(assignedScene, access ?? {}), row.stage, row.subject_key, {
          bridge: true, oneSubject: true, nodeId: row.manual_node_id || undefined
        })) return reply({ error: 'question_study_not_found' }, 404);
      }
      try {
        const res = await getQuestionFullDeepStudyAndTrackView(env.DB, { qId, taskId, profileId });
        return reply({ ok: true, ...res });
      } catch (err) {
        return reply({ error: 'question_study_not_found', message: err.message }, 404);
      }
    }

    if (path === '/api/v1/art-sprint/question-study/save-note' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, 64 * 1024);
      const ownerId = ownStudentId || String(body.studentId || body.guestId || 'guest_demo').trim().slice(0, 64);
      try {
        const res = await saveArtMicroNote(env.DB, {
          ownerId,
          subjectKey: String(body.subjectKey || 'math').trim(),
          sourceQuestionId: String(body.sourceQuestionId || '').trim(),
          title: String(body.title || '').trim(),
          contentMarkdown: String(body.contentMarkdown || ''),
          contentJson: safeParseJsonObj(body.contentJson)
        });
        return reply({ ok: true, ...res });
      } catch (err) {
        return reply({ error: 'save_art_micro_note_failed', message: err.message }, 400);
      }
    }

    // ==================== 6B. 【九维学母题 · 六科真题母题多维解析库】免登分页直达接口 ====================
    if (path === '/api/v1/art-sprint/mother-bank' && request.method === 'GET') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const allowedSubjs = ['cn', 'math', 'en', 'politics', 'hist', 'geo'];
      const rawSubj = String(url.searchParams.get('subjectKey') || 'math').trim();
      const subjectKey = allowedSubjs.includes(rawSubj) ? rawSubj : 'math';
      checkMembershipScope(artMembership, artBand, subjectKey);
      const chapterId = String(url.searchParams.get('chapterId') || 'all').trim();
      const difficulty = String(url.searchParams.get('difficulty') || 'all').trim();
      const qtype = String(url.searchParams.get('qtype') || 'all').trim();
      const keyword = String(url.searchParams.get('keyword') || '').trim();
      const page = Math.max(1, Math.trunc(Number(url.searchParams.get('page') || 1)));
      const pageSize = Math.max(5, Math.min(20, Math.trunc(Number(url.searchParams.get('pageSize') || 10))));
      const offset = (page - 1) * pageSize;

      const tree = getSeniorCatalogTree([subjectKey])[subjectKey] || { label: SUBJECT_LABELS[subjectKey] || subjectKey, chapters: [] };
      const chapters = (tree.chapters || []).map(ch => ({
        chapterId: ch.chapterId,
        chapterTitle: ch.title,
        nodeIds: (ch.items || []).map(it => it.nodeId)
      }));
      const nodeMap = new Map();
      for (const ch of (tree.chapters || [])) {
        for (const it of (ch.items || [])) {
          nodeMap.set(it.nodeId, { title: it.title, chapterId: ch.chapterId, chapterTitle: ch.title });
        }
      }

      const whereClauses = [
        `stage = 'senior'`,
        `subject_key = ?`,
        `COALESCE(review_status, 'unreviewed') NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')`
      ];
      const binds = [subjectKey];
      if (artFoundationMembership(artMembership, artBand, subjectKey)) whereClauses.push(ART_FOUNDATION_QUESTION_SQL.replaceAll('q.', ''));

      if (subjectKey === 'en') {
        whereClauses.push(`question_type NOT LIKE '%听力%'`);
        whereClauses.push(`(manual_node_id IS NULL OR manual_node_id NOT LIKE 'senior_en_c26%')`);
      }

      if (chapterId && chapterId !== 'all') {
        const matchedChap = chapters.find(c => c.chapterId === chapterId);
        if (matchedChap && matchedChap.nodeIds.length) {
          const ph = matchedChap.nodeIds.map(() => '?').join(',');
          whereClauses.push(`(manual_node_id IN (${ph}) OR manual_node_id LIKE ?)`);
          binds.push(...matchedChap.nodeIds, `${chapterId}_%`);
        } else {
          whereClauses.push(`manual_node_id LIKE ?`);
          binds.push(`${chapterId}_%`);
        }
      }

      if (difficulty && difficulty !== 'all') {
        if (difficulty === '中等') {
          whereClauses.push(`difficulty IN ('中等', '中档')`);
        } else {
          whereClauses.push(`difficulty = ?`);
          binds.push(difficulty);
        }
      }

      if (qtype && qtype !== 'all' && subjectKey !== 'en') {
        const qtSql = buildSqlQuestionTypeClause(qtype);
        if (qtSql) whereClauses.push(qtSql);
      }

      const isGuestPreview = !membershipAllows(artMembership, artBand, subjectKey) && optRole !== 'teacher';
      if (isGuestPreview) whereClauses.push("review_status IN ('approved', 'verified')");
      if (keyword) {
        whereClauses.push(isGuestPreview ? `(stem_text LIKE ? OR question_type LIKE ?)` : `(stem_text LIKE ? OR analysis_text LIKE ? OR question_type LIKE ?)`);
        const pat = `%${keyword}%`;
        binds.push(...(isGuestPreview ? [pat, pat] : [pat, pat, pat]));
      }

      const whereSql = whereClauses.join(' AND ');
      const richOrderExpr = `CASE WHEN length(COALESCE(math_study_json,'')) > 20 OR length(COALESCE(en_study_json,'')) > 20 OR length(COALESCE(politics_study_json,'')) > 20 OR length(COALESCE(hist_study_json,'')) > 20 THEN 0 ELSE 1 END`;

      let total = 0;
      let totalPages = 1;
      let items = [];

      if (subjectKey === 'en') {
        const enRowsRes = await env.DB.prepare(
          `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type,
                  stem_text, options_json, answer_text, analysis_text,
                  COALESCE(diagram_svg, '') AS diagram_svg,
                  COALESCE(image_url, '') AS image_url,
                  COALESCE(paper_year, '') AS paper_year,
                  COALESCE(paper_region, '') AS paper_region,
                  COALESCE(en_study_json, '') AS en_study_json,
                  COALESCE(hist_study_json, '') AS hist_study_json,
                  COALESCE(politics_study_json, '') AS politics_study_json,
                  COALESCE(math_study_json, '') AS math_study_json,
                  source_file_name, review_status, created_at
           FROM question_bank
           WHERE ${whereSql}
           ORDER BY ${richOrderExpr}, CASE WHEN review_status = 'approved' THEN 0 ELSE 1 END, created_at DESC`
        ).bind(...binds).all().catch(() => ({ results: [] }));

        const matchedEn = [];
        for (const row of (enRowsRes?.results || [])) {
          let enStudy = null;
          if (row.en_study_json) {
            try { enStudy = JSON.parse(row.en_study_json); } catch (_) { enStudy = null; }
          }
          const meta = extractEnglishQuestionMeta(row, enStudy);
          if (qtype && qtype !== 'all' && !matchesEnglishCategoryFilter(meta, row, qtype)) continue;
          matchedEn.push({ row, enStudy, meta });
        }
        total = matchedEn.length;
        totalPages = Math.max(1, Math.ceil(total / pageSize));
        const clampedPage = Math.min(page, totalPages);
        const clampedOffset = (clampedPage - 1) * pageSize;
        items = matchedEn.slice(clampedOffset, clampedOffset + pageSize).map(({ row, enStudy, meta }) => {
          let parsedOpts = [];
          try {
            parsedOpts = JSON.parse(row.options_json || '[]');
            if (!Array.isArray(parsedOpts)) parsedOpts = [];
          } catch (_) { parsedOpts = []; }
          const nodeInfo = nodeMap.get(row.manual_node_id) || null;
          return {
            qId: row.q_id,
            stage: row.stage || 'senior',
            subjectKey: row.subject_key || subjectKey,
            subjectLabel: SUBJECT_LABELS[subjectKey] || tree.label || subjectKey,
            chapterTitle: nodeInfo?.chapterTitle || '',
            manualNodeId: row.manual_node_id || '',
            manualNodeTitle: nodeInfo?.title || '',
            difficulty: row.difficulty === '中档' ? '中等' : (row.difficulty || '中等'),
            questionType: meta.enCategory || row.question_type || '母题精讲',
            meta,
            stem: row.stem_text || '',
            options: parsedOpts,
            answer: row.answer_text || '',
            analysis: row.analysis_text || '',
            enStudy,
            histStudy: null,
            politicsStudy: null,
            mathStudy: null,
            diagramSvg: row.diagram_svg || '',
            imageUrl: row.image_url || '',
            sourceFileName: row.source_file_name || '',
            reviewStatus: row.review_status || 'unreviewed'
          };
        });
      } else {
        const countRow = await env.DB.prepare(
          `SELECT COUNT(*) AS cnt FROM question_bank WHERE ${whereSql}`
        ).bind(...binds).first().catch(() => ({ cnt: 0 }));
        total = Number(countRow?.cnt || 0);
        totalPages = Math.max(1, Math.ceil(total / pageSize));
        const clampedPage = Math.min(page, totalPages);
        const clampedOffset = (clampedPage - 1) * pageSize;

        const qRows = total > 0
          ? await env.DB.prepare(
              `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type,
                      stem_text, options_json, answer_text, analysis_text,
                      COALESCE(diagram_svg, '') AS diagram_svg,
                      COALESCE(image_url, '') AS image_url,
                      COALESCE(en_study_json, '') AS en_study_json,
                      COALESCE(hist_study_json, '') AS hist_study_json,
                      COALESCE(politics_study_json, '') AS politics_study_json,
                      COALESCE(math_study_json, '') AS math_study_json,
                      source_file_name, review_status, created_at
               FROM question_bank
               WHERE ${whereSql}
               ORDER BY ${richOrderExpr}, CASE WHEN review_status = 'approved' THEN 0 ELSE 1 END, created_at DESC
               LIMIT ? OFFSET ?`
            ).bind(...binds, pageSize, clampedOffset).all().catch(() => ({ results: [] }))
          : { results: [] };

        items = (qRows?.results || []).map(reviewedBankQuestion).map(row => {
          let parsedOpts = [];
          try {
            parsedOpts = JSON.parse(row.options_json || '[]');
            if (!Array.isArray(parsedOpts)) parsedOpts = [];
          } catch (_) { parsedOpts = []; }
          let enStudy = null;
          if (row.en_study_json) {
            try { enStudy = JSON.parse(row.en_study_json); } catch (_) { enStudy = null; }
          }
          let histStudy = null;
          if (row.hist_study_json) {
            try { histStudy = JSON.parse(row.hist_study_json); } catch (_) { histStudy = null; }
          }
          let politicsStudy = null;
          if (row.politics_study_json) {
            try { politicsStudy = JSON.parse(row.politics_study_json); } catch (_) { politicsStudy = null; }
          }
          const mathStudy = parseStudyJson(row.math_study_json);
          const nodeInfo = nodeMap.get(row.manual_node_id) || null;
          return {
            qId: row.q_id,
            stage: row.stage || 'senior',
            subjectKey: row.subject_key || subjectKey,
            subjectLabel: SUBJECT_LABELS[subjectKey] || tree.label || subjectKey,
            chapterTitle: nodeInfo?.chapterTitle || '',
            manualNodeId: row.manual_node_id || '',
            manualNodeTitle: nodeInfo?.title || '',
            difficulty: row.difficulty === '中档' ? '中等' : (row.difficulty || '中等'),
            questionType: row.question_type || '母题精讲',
            stem: row.stem_text || '',
            options: parsedOpts,
            answer: row.answer_text || '',
            analysis: row.analysis_text || '',
            enStudy,
            histStudy,
            politicsStudy,
            mathStudy,
            diagramSvg: row.diagram_svg || '',
            imageUrl: row.image_url || '',
            sourceFileName: row.source_file_name || '',
            reviewStatus: row.review_status || 'unreviewed'
          };
        });
      }

      // 语文或无题目筛选兜底：回退读取 art_recitation_bank 必背微练母题卡
      if (total === 0 && (subjectKey === 'cn' || (!keyword && chapterId === 'all' && difficulty === 'all' && qtype === 'all'))) {
        const recWhere = ['subject_key = ?'];
        const recBinds = [subjectKey];
        if (keyword) {
          recWhere.push(isGuestPreview ? '(title LIKE ? OR prompt_text LIKE ?)' : '(title LIKE ? OR prompt_text LIKE ? OR content_text LIKE ?)');
          const pat = `%${keyword}%`;
          recBinds.push(...(isGuestPreview ? [pat, pat] : [pat, pat, pat]));
        }
        const recCntRow = await env.DB.prepare(
          `SELECT COUNT(*) AS cnt FROM art_recitation_bank WHERE ${recWhere.join(' AND ')}`
        ).bind(...recBinds).first().catch(() => ({ cnt: 0 }));
        const recTotal = Number(recCntRow?.cnt || 0);
        if (recTotal > 0) {
          total = recTotal;
          totalPages = Math.max(1, Math.ceil(total / pageSize));
          const recPage = Math.min(page, totalPages);
          const recOffset = (recPage - 1) * pageSize;
          const recRows = await env.DB.prepare(
            `SELECT item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, manual_node_id
             FROM art_recitation_bank
             WHERE ${recWhere.join(' AND ')}
             ORDER BY priority_weight DESC, item_id
             LIMIT ? OFFSET ?`
          ).bind(...recBinds, pageSize, recOffset).all().catch(() => ({ results: [] }));
          items = (recRows?.results || []).map(r => {
            const nodeInfo = nodeMap.get(r.manual_node_id) || null;
            return {
              qId: `recit:${r.item_id}`,
              itemKind: 'recitation_drill',
              stage: 'senior',
              subjectKey,
              subjectLabel: SUBJECT_LABELS[subjectKey] || tree.label || subjectKey,
              chapterTitle: nodeInfo?.chapterTitle || r.category || '必背母题精讲',
              manualNodeId: r.manual_node_id || '',
              manualNodeTitle: nodeInfo?.title || r.title || r.category || '必背核心母题',
              difficulty: r.difficulty_tier || '基础',
              questionType: r.category || '必背母题卡',
              stem: `【${r.category || '核心母题'} · ${r.title || ''}】\n${r.prompt_text || '请先尝试独立作答/默写，再展开查看多维解析与易错避坑：'}`,
              options: [],
              answer: r.content_text || '',
              analysis: r.memory_tip ? `命题陷阱与记忆口诀：${r.memory_tip}` : '对照标准原文与采分点，逐字排查易错字与答题规范。',
              enStudy: null,
              histStudy: null,
              politicsStudy: null,
              mathStudy: null,
              diagramSvg: '',
              imageUrl: '',
              sourceFileName: '九维母题必背精讲库',
              reviewStatus: 'approved'
            };
          });
        }
      }

      if (isGuestPreview) {
        items = items.map((item, idx) => {
          const globalIndex = (Math.min(page, totalPages) - 1) * pageSize + idx + 1;
          return {
            qId: item.qId,
            stage: item.stage,
            subjectKey: item.subjectKey,
            subjectLabel: item.subjectLabel,
            chapterTitle: item.chapterTitle,
            manualNodeId: item.manualNodeId,
            manualNodeTitle: item.manualNodeTitle,
            difficulty: item.difficulty,
            questionType: item.questionType,
            stem: item.stem,
            options: item.options,
            answer: '',
            analysis: '',
            enStudy: null,
            histStudy: null,
            politicsStudy: null,
            mathStudy: null,
            diagramSvg: '',
            imageUrl: item.imageUrl,
            sourceFileName: item.sourceFileName,
            reviewStatus: item.reviewStatus,
            globalIndex,
            previewOnly: true
          };
        });
      } else {
        items = items.map((item, idx) => ({
          ...item,
          globalIndex: (Math.min(page, totalPages) - 1) * pageSize + idx + 1,
          locked: false
        }));
      }

      return reply({
        ok: true,
        subjectKey,
        subjectLabel: SUBJECT_LABELS[subjectKey] || tree.label || subjectKey,
        total,
        page: Math.min(page, totalPages),
        pageSize,
        totalPages,
        isGuest: isGuestPreview,
        previewOnly: isGuestPreview,
        guestPreviewLimit: isGuestPreview ? 1 : undefined,
        chapters,
        items
      });
    }

    // ==================== 7. 【全科考点目录消灯总表】与【重点攻克自动生成靶向讲义】 ====================
    if (path === '/api/v1/art-sprint/light-table' && request.method === 'GET') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const profileId = String(url.searchParams.get('profileId') || '').trim();
      if (!profileId) return reply({ error: 'missing_profile_id', message: '缺少 profileId。' }, 400);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
      if (!profRow) return reply({ error: 'profile_not_found', message: '未找到对应的冲刺档案。' }, 404);

      const data = await queryProfileLightNodes(env.DB, {
        profileRow: profRow,
        subjectKey: String(url.searchParams.get('subjectKey') || '').trim(),
        filter: String(url.searchParams.get('filter') || 'all').trim(),
        search: String(url.searchParams.get('search') || '').trim(),
        page: Number(url.searchParams.get('page') || 1),
        pageSize: Number(url.searchParams.get('pageSize') || 50),
        todayDate: String(url.searchParams.get('todayDate') || '').trim()
      });
      return reply({ ok: true, ...data });
    }

    if (path === '/api/v1/art-sprint/light-table/clear-nodes' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      const profileId = String(body.profileId || '').trim();
      if (!profileId) return reply({ error: 'missing_profile_id', message: '缺少 profileId。' }, 400);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
      if (!profRow) return reply({ error: 'profile_not_found', message: '未找到对应的冲刺档案。' }, 404);

      try {
        const res = await clearLightNodesInD1(env.DB, {
          profileRow: profRow,
          nodeIds: Array.isArray(body.nodeIds) ? body.nodeIds : [],
          variantPassed: body.variantPassed !== false,
          recitationPassed: body.recitationPassed !== false,
          clearedDate: String(body.clearedDate || '').trim()
        });
        const catalogProgress = await computeLiveCatalogProgress(env.DB, res.profile.profileId).catch(() => null);
        return reply({ ok: true, ...res, catalogProgress });
      } catch (err) {
        return reply({ error: err.code || 'clear_light_nodes_failed', message: err.message }, 400);
      }
    }

    if (path === '/api/v1/art-sprint/node-study' && request.method === 'GET') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const nodeId = String(url.searchParams.get('nodeId') || '').trim();
      if (!nodeId) return reply({ error: 'missing_node_id', message: '缺少考点 nodeId。' }, 400);
      if (scopedPlan) {
        const node = await membershipNode(env.DB, nodeId);
        checkScope(node?.stage, node?.subjectKey);
      }
      if (nodeId.startsWith('junior_math_pep_') && !optRole) return reply({ error: 'login_required' }, 401);
      try {
        const questionFilter = artFoundationMembership(artMembership, artBand, findManualNodeById(nodeId)?.subjectKey)
          ? isArtFoundationQuestion : undefined;
        const data = await getNodeStudyPreview(env.DB, nodeId, { questionFilter });
        return reply({ ok: true, ...data });
      } catch (err) {
        return reply({ error: 'node_study_failed', message: err.message }, 404);
      }
    }

    if (path === '/api/v1/art-sprint/targeted-handout/generate' && request.method === 'POST') {
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      await ensureD1Tables(env.DB);
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      const profileId = String(body.profileId || '').trim();
      if (!profileId) return reply({ error: 'missing_profile_id', message: '缺少 profileId。' }, 400);
      const profRow = await env.DB.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
      if (!profRow) return reply({ error: 'profile_not_found', message: '未找到对应的冲刺档案。' }, 404);
      if (scopedPlan) {
        if (profRow.student_id !== memberIdentity.studentId) return reply({ error: 'profile_not_found' }, 404);
        checkScope('art_culture', body.subjectKey);
        for (const id of Array.isArray(body.nodeIds) ? body.nodeIds : []) {
          const node = await membershipNode(env.DB, id);
          checkScope('art_culture', node?.subjectKey);
          if (node?.subjectKey !== body.subjectKey) checkScope('', '');
        }
        if (body.taskId && !body.nodeIds?.length) checkScope('', '');
      }

      const taskId = String(body.taskId || '').trim();
      const taskRow = taskId
        ? await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskId).first().catch(() => null)
        : null;

      try {
        const handout = await generateTargetedHandoutData(env.DB, {
          profileRow: profRow,
          nodeIds: Array.isArray(body.nodeIds) ? body.nodeIds : [],
          taskRow,
          slotId: String(body.slotId || '').trim(),
          subjectKey: String(body.subjectKey || '').trim(),
          customTitle: String(body.title || '').trim()
        });
        return reply({ ok: true, handout });
      } catch (err) {
        return reply({ error: 'targeted_handout_failed', message: err.message }, 400);
      }
    }

    return reply({ error: 'art_sprint_route_not_found' }, 404);
  }

  // ==================== 全站 Word (.docx) 生成、R2 归档与【我的下载文件】中心接口 ====================
  if (path.startsWith('/api/v1/downloads/')) {
    if (!sameOrigin(request, url) && request.method !== 'GET') {
      return reply({ error: 'origin_not_allowed' }, 403);
    }
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const identity = await resolveAccessIdentity(request, env, url);
    const optRole = identity?.role;
    if (!optRole && hasConfiguredAccessCode(env)) {
      return reply({
        error: 'guest_export_blocked',
        message: '访客体验模式暂不支持导出，请联系百步亭现代城一区商铺 授课老师 18986280310 解锁完整学员权限'
      }, 403);
    }

    const resolveOwnerUserId = (bodyObj = {}) => {
      if (identity && optRole !== 'admin' && !identity.shared) return identity.studentId;
      const raw = String(
        bodyObj.userId
        || bodyObj.studentId
        || bodyObj.guestId
        || url.searchParams.get('userId')
        || url.searchParams.get('studentId')
        || url.searchParams.get('guestId')
        || (optRole === 'admin' ? 'admin' : '')
      ).trim();
      const safe = raw.replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 80);
      return safe.length >= 2 ? safe : '';
    };
    const ownedArtProfile = async profileId => {
      const row = await env.DB.prepare('SELECT * FROM art_student_profiles WHERE profile_id = ?').bind(profileId).first();
      return optRole === 'student' && !identity.shared && row?.student_id !== identity.studentId ? null : row;
    };

    const formatDownloadRow = (r, uid) => env.CONTENT_LIBRARY_EXPORT_POLICY==='per-item' && optRole!=='admin' && teachingFile(r.file_type) ? {
      fileId:r.file_id, fileType:r.file_type, fileName:r.file_name,fileSize:Number(r.file_size||0),createdAt:r.created_at, requiresGrant:true
    } : ({
      fileId: r.file_id,
      userId: r.user_id,
      profileName: r.profile_name || '',
      fileType: r.file_type,
      fileName: r.file_name,
      fileSize: Number(r.file_size || 0),
      ...(!isPrivateStudentFileKey(r.r2_key) ? { r2Key: r.r2_key } : {}),
      createdAt: r.created_at,
      downloadUrl: `/api/v1/downloads/file/${encodeURIComponent(r.file_id)}?userId=${encodeURIComponent(uid || r.user_id)}`
    });

    if (path === '/api/v1/downloads/kickoff-options' && request.method === 'GET') {
      if (!['admin', 'teacher'].includes(optRole)) return reply({ error: 'kickoff_access_denied' }, 403);
      return reply({ ok: true, lessons: await listArtLesson1KickoffOptions(env.DB, identity) });
    }

    if (path === '/api/v1/downloads/generate' && request.method === 'POST') {
      const body = await readJsonBody(request, MAX_BODY);
      const docType = String(body?.docType || '').trim();
      const isKickoff = docType === ART_LESSON1_KICKOFF_TYPE;
      const isKnowledge = docType === KNOWLEDGE_MANUAL_TYPE;
      if (optRole === 'teacher' && !isKickoff && !isKnowledge) {
        return reply({ error: 'role_not_allowed', message: '当前角色无权导出此文档。' }, 403);
      }
      if (isKickoff && !['admin', 'teacher'].includes(optRole)) return reply({ error: 'kickoff_access_denied' }, 403);
      if (isKnowledge && (!identity?.studentId || identity.shared || identity.trial || !['student', 'teacher', 'admin'].includes(optRole))) {
        return reply({ error: 'knowledge_login_required', message: '请登录个人账号后导出知识手册。' }, 403);
      }
      let membershipScope;
      if (scopedPlan) {
        let band = body.stage || 'art_culture';
        let subject = body.subjectKey || body.subject || body.options?.subjectKey;
        if (docType === 'node_study_handout') {
          const nodeId = body.nodeId || body.options?.nodeId;
          const node = await membershipNode(env.DB, nodeId);
          band = node?.stage || body.question?.stage || body.stage;
          subject = node?.subjectKey || body.question?.subjectKey;
          if (nodeId && !node) checkScope('', '');
        } else if (!isKnowledge && !['targeted_handout_student', 'targeted_handout_teacher',
          'wrong_book_blank', 'wrong_book_full', 'light_category_list'].includes(docType)) {
          band = 'art_culture';
          subject = 'all';
        }
        const fullSprint = ['mock_report', 'mock_exam', 'proposal'].includes(docType);
        band = memberStage(memberIdentity, band);
        checkMembershipScope(access, band, subject, { fullSprint });
        membershipScope = { band, subject };
      }
      if (!env.DOWNLOADS_BUCKET) {
        return reply({ error: 'r2_not_configured', message: '站点 R2 下载存储桶尚未配置。' }, 503);
      }
      const userId = isKickoff || isKnowledge ? identity.studentId : resolveOwnerUserId(body);
      if (!userId) return reply({ error: 'missing_user_id', message: '缺少当前学员或游客身份标识。' }, 400);

      if (identity?.trial && ['targeted_handout', 'node_study_handout'].includes(docType)) {
        const status = await getMemberStatusAndAlerts(env.DB, { studentId: userId, includeAlerts: false });
        if (!status.isMember) {
          return reply({ error: 'trial_workspace_required', message: '请从工作台的「计划与讲义」领取免费讲义。' }, 403);
        }
      }
      let built = null;

      try {
        if (isKnowledge) {
          const kbViewer = await getKnowledgeViewer(env.DB, identity, access);
          built = await buildKnowledgeChapterManual(env.DB, {
            ...kbViewer,
            contentStage: knowledgeContentStageFor(url, identity, kbViewer, access)
          }, body);
        } else if (isKickoff) {
          const handout = await buildArtLesson1Kickoff(env.DB, identity, {
            studentId: body.studentId, subjectKey: body.subjectKey, lessonId: body.lessonId
          });
          built = buildArtLesson1KickoffDocx({ handout });
        } else if (docType === 'proposal') {
          const profileId = String(body.profileId || '').trim();
          if (!profileId) return reply({ error: 'missing_profile_id', message: '缺少冲刺方案 profileId。' }, 400);
          const profRow = await ownedArtProfile(profileId);
          if (!profRow) return reply({ error: 'profile_not_found', message: '未找到对应的冲刺档案。' }, 404);
          const tasksRes = await env.DB.prepare('SELECT * FROM art_daily_tasks WHERE profile_id=? ORDER BY day_index ASC').bind(profileId).all();
          const tasks = (tasksRes?.results || []).map(formatArtTaskRow);
          const sampleTask = tasks.find(t => t.taskKind === 'study' && (t.offlineLessons || []).length === 2)
            || tasks.find(t => t.taskKind === 'study' && (t.offlineLessons || []).length > 0)
            || tasks.find(t => t.taskKind === 'study')
            || null;
          built = buildProposalDocx({
            profile: formatArtProfileRow(profRow),
            sampleStudyTask: sampleTask,
            promoCopy: PARENT_PROMO_COPY
          });
        } else if (docType === 'task_packet' || docType === 'recitation_sheet' || docType === 'slot_task') {
          const taskId = String(body.taskId || '').trim();
          const profileId = String(body.profileId || '').trim();
          const dayIndex = Number(body.dayIndex || 0);
          let taskRow = null;
          if (taskId) {
            taskRow = await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskId).first();
          } else if (profileId && dayIndex > 0) {
            taskRow = await env.DB.prepare(`SELECT * FROM art_daily_tasks WHERE profile_id = ? AND day_index = ?`).bind(profileId, dayIndex).first();
          }
          if (!taskRow) return reply({ error: 'task_not_found', message: '未找到指定学习日任务单。' }, 404);
          const profRow = await ownedArtProfile(taskRow.profile_id);
          if (!profRow) return reply({ error: 'profile_not_found', message: '未找到所属冲刺档案。' }, 404);

          const syncRes = await syncTaskQuestionsToTargetNodes(env.DB, { profileRow: profRow, taskRow }).catch(() => null);
          const packet = await buildOrLoadDailyTaskPacket(env.DB, { taskRow: syncRes?.taskRow || taskRow, profileRow: profRow });
          await env.DB.prepare(
            `UPDATE art_daily_tasks
             SET printed_at = COALESCE(printed_at, datetime('now')),
                 status = CASE WHEN status = 'pending' THEN 'printed' ELSE status END,
                 updated_at = datetime('now')
             WHERE task_id = ?`
          ).bind(taskRow.task_id).run().catch(() => {});

          if (docType === 'slot_task') {
            const slotId = String(body.slotId || '').trim();
            if (!slotId) return reply({ error: 'missing_slot_id', message: '缺少单时段 slotId。' }, 400);
            built = buildSlotTaskDocx({
              profile: packet.profile,
              packet,
              slotId,
              options: body.options || {}
            });
          } else {
            const opts = { ...(body.options || {}) };
            if (docType === 'recitation_sheet') {
              opts.includePractice = false;
              opts.includeConsolidation = false;
              opts.includeLecture = false;
              opts.includeRecitation = true;
            }
            built = buildTaskPacketDocx({
              profile: packet.profile,
              packet,
              options: opts
            });
          }
        } else if (docType === 'mock_exam' || docType === 'mock_report') {
          const mockId = String(body.mockId || '').trim();
          if (!mockId) return reply({ error: 'missing_mock_id', message: '缺少模考记录 mockId。' }, 400);
          const mockRow = await env.DB.prepare(`SELECT * FROM art_mock_exams WHERE mock_id = ?`).bind(mockId).first();
          if (!mockRow) return reply({ error: 'mock_not_found', message: '未找到对应模考记录。' }, 404);
          const profRow = await ownedArtProfile(mockRow.profile_id);
          if (!profRow) return reply({ error: 'profile_not_found', message: '未找到所属冲刺档案。' }, 404);
          const profileObj = formatArtProfileRow(profRow);
          const mockObj = formatMockRow(mockRow);
          built = docType === 'mock_report'
            ? buildMockReportDocx({ profile: profileObj, mockExam: mockObj })
            : buildMockExamDocx({ profile: profileObj, mockExam: mockObj });
        } else if (docType === 'targeted_handout_student' || docType === 'targeted_handout_teacher') {
          const profileId = String(body.profileId || '').trim();
          if (!profileId) return reply({ error: 'missing_profile_id', message: '缺少冲刺方案 profileId。' }, 400);
          const profRow = await ownedArtProfile(profileId);
          if (!profRow) return reply({ error: 'profile_not_found', message: '未找到对应的冲刺档案。' }, 404);
          let handout = body.handout && Array.isArray(body.handout.nodes) ? body.handout : null;
          if (!handout) {
            const taskId = String(body.taskId || '').trim();
            const taskRow = taskId
              ? await env.DB.prepare('SELECT * FROM art_daily_tasks WHERE task_id=? AND profile_id=?').bind(taskId,profileId).first()
              : null;
            if (taskId && !taskRow) return reply({ error:'task_not_found', message:'未找到该档案下的任务单。' },404);
            handout = await generateTargetedHandoutData(env.DB, {
              profileRow: profRow,
              nodeIds: Array.isArray(body.nodeIds) ? body.nodeIds : [],
              taskRow,
              slotId: String(body.slotId || '').trim(),
              subjectKey: String(body.subjectKey || '').trim(),
              customTitle: String(body.title || '').trim()
            });
          }
          if (scopedPlan) {
            for (const node of handout.nodes || []) checkScope('art_culture', node.subjectKey);
          }
          built = buildTargetedHandoutDocx({
            profile: formatArtProfileRow(profRow),
            handout,
            edition: docType === 'targeted_handout_teacher' ? 'teacher' : 'student'
          });
        } else if (docType === 'light_progress_report') {
          const profileId = String(body.profileId || '').trim();
          if (!profileId) return reply({ error: 'missing_profile_id', message: '缺少冲刺方案 profileId。' }, 400);
          const profRow = await ownedArtProfile(profileId);
          if (!profRow) return reply({ error: 'profile_not_found', message: '未找到对应的冲刺档案。' }, 404);
          const reportData = await buildLightProgressReportPayload(env.DB, { profileRow: profRow });
          built = buildLightProgressReportDocx({
            profile: formatArtProfileRow(profRow),
            ...reportData
          });
        } else if (docType === 'light_category_list') {
          const profileId = String(body.profileId || '').trim();
          if (!profileId) return reply({ error: 'missing_profile_id', message: '缺少冲刺方案 profileId。' }, 400);
          const profRow = await ownedArtProfile(profileId);
          if (!profRow) return reply({ error: 'profile_not_found', message: '未找到对应的冲刺档案。' }, 404);
          const filter = String(body.filter || body.options?.filter || 'all').trim();
          const subjectKey = String(body.subjectKey || body.options?.subjectKey || '').trim();
          const search = String(body.search || body.options?.search || '').trim();
          const catData = await buildLightCategoryListPayload(env.DB, {
            profileRow: profRow,
            filter,
            subjectKey,
            search
          });
          built = buildLightCategoryListDocx({
            profile: formatArtProfileRow(profRow),
            ...catData
          });
        } else if (docType === 'node_study_handout') {
          const nodeId = String(body.nodeId || body.options?.nodeId || '').trim();
          const edition = String(body.edition || body.options?.edition || 'teacher').trim() === 'student' ? 'student' : 'teacher';
          const profileId = String(body.profileId || '').trim();
          const profRow = profileId
            ? await ownedArtProfile(profileId)
            : null;
          if (profileId && optRole === 'student' && !identity.shared && !profRow) {
            return reply({ error:'profile_not_found', message:'未找到对应的冲刺档案。' },404);
          }
          const profileObj = profRow
            ? formatArtProfileRow(profRow)
            : { displayName: String(body.displayName || '艺考冲刺学员').trim() || '艺考冲刺学员' };
          let studyData = null;
          if (nodeId) {
            const questionFilter = artFoundationMembership(access ?? {}, membershipScope?.band, membershipScope?.subject)
              ? isArtFoundationQuestion : undefined;
            studyData = await getNodeStudyPreview(env.DB, nodeId, { questionFilter });
          } else if (body.question && typeof body.question === 'object') {
            const qObj = body.question;
            studyData = {
              node: {
                nodeId: qObj.manualNodeId || '',
                subjectKey: qObj.subjectKey || 'math',
                subjectLabel: qObj.subjectLabel || SUBJECT_LABELS[qObj.subjectKey] || '学科',
                chapterTitle: '',
                title: qObj.manualNodeTitle || qObj.questionType || '题目深度精讲'
              },
              conceptCard: { blocks: [] },
              recitations: [],
              questions: [qObj]
            };
          } else {
            return reply({ error: 'missing_node_id', message: '缺少考点 nodeId 或题目信息。' }, 400);
          }
          built = buildNodeStudyHandoutDocx({
            profile: profileObj,
            ...studyData,
            edition
          });
        } else if (docType === 'wrong_book_blank' || docType === 'wrong_book_full') {
          const profileId = String(body.profileId || '').trim();
          if (!profileId) return reply({ error: 'missing_profile_id', message: '缺少冲刺方案 profileId。' }, 400);
          const profRow = await ownedArtProfile(profileId);
          if (!profRow) return reply({ error: 'profile_not_found', message: '未找到对应的冲刺档案。' }, 404);
          const subjectFilter = String(body.subjectKey || body.options?.subjectKey || 'all').trim();
          const statusFilter = String(body.status || body.options?.status || 'all').trim();
          const wb = await getWrongBookAndStubbornZone(env.DB, {
            profileRow: profRow,
            subjectKey: subjectFilter,
            status: statusFilter
          });
          built = buildWrongBookHandbookDocx({
            profile: formatArtProfileRow(profRow),
            items: wb.items || [],
            redRecitations: wb.redRecitations || [],
            edition: docType === 'wrong_book_blank' ? 'blank' : 'teacher',
            subjectFilter,
            statusFilter
          });
        } else if (docType === 'art_compendium_full' || docType === 'art_compendium_blank') {
          const isBlank = docType === 'art_compendium_blank';
          const prebuiltKey = isBlank
            ? 'compendium/art-5subject-recitation-blank.docx'
            : 'compendium/art-5subject-recitation-full.docx';
          const obj = await env.DOWNLOADS_BUCKET.get(prebuiltKey);
          if (!obj) {
            return reply({ error: 'compendium_not_ready', message: '五科核心必背合集暂未同步到云端存储。' }, 404);
          }
          const ab = typeof obj.arrayBuffer === 'function' ? await obj.arrayBuffer() : obj.body;
          built = {
            bytes: ab instanceof Uint8Array ? ab : new Uint8Array(ab),
            fileType: docType,
            profileName: '湖北新高考艺考420-480分冲刺',
            fileName: isBlank
              ? '艺考生五科核心必背合集（挖空默写版）.docx'
              : '艺考生五科核心必背合集（完整背诵版）.docx'
          };
        } else if (['study_report', 'exam_paper', 'study_notes', 'generic_doc'].includes(docType)) {
          const payload = (body.genericPayload && typeof body.genericPayload === 'object') ? body.genericPayload : {};
          built = buildGenericDocx({
            ...payload,
            fileType: docType
          });
        } else {
          return reply({ error: 'unsupported_doc_type', message: `不支持的导出文档类型：${docType}` }, 400);
        }
      } catch (err) {
        if ((isKickoff || isKnowledge || err.code === 'membership_subject_required') && err.status) {
          return reply({ error: err.code || (isKickoff ? 'kickoff_unavailable' : 'docx_build_failed'), message: err.message }, err.status);
        }
        return reply({ error: 'docx_build_failed', message: `生成 Word 文档失败：${err?.message || ''}` }, 500);
      }

      if (!built || !(built.bytes instanceof Uint8Array)) {
        return reply({ error: 'docx_build_empty' }, 500);
      }

      const fileId = `dl_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
      const protectedFile = isKickoff || built.privateFile === true;
      const r2Key = protectedFile ? privateStudentFileKey(fileId) : `downloads/${userId}/${fileId}.docx`;
      if (protectedFile) await putPrivateStudentFile(env, r2Key, built.bytes);
      else await env.DOWNLOADS_BUCKET.put(r2Key, built.bytes, {
        httpMetadata: {
          contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        },
        customMetadata: {
          userId,
          fileType: built.fileType || docType,
          fileName: built.fileName
        }
      });

      await insertDownload(env.DB, { fileId, userId, profileName: String(built.profileName || '').slice(0, 64),
        fileType: String(built.fileType || docType).slice(0, 40), fileName: String(built.fileName).slice(0, 160),
        fileSize: built.bytes.byteLength, r2Key, membershipScope }).run().catch(async err => {
        await env.DOWNLOADS_BUCKET.delete(r2Key).catch(() => {});
        throw err;
      });

      const savedRow = await env.DB.prepare(
        `SELECT * FROM user_download_files WHERE file_id = ?`
      ).bind(fileId).first();

      return reply({
        ok: true,
        file: savedRow ? formatDownloadRow(savedRow, userId) : {
          fileId,
          userId,
          profileName: built.profileName || '',
          fileType: built.fileType || docType,
          fileName: built.fileName,
          fileSize: built.bytes.byteLength,
          ...(!protectedFile ? { r2Key } : {}),
          createdAt: new Date().toISOString(),
          downloadUrl: `/api/v1/downloads/file/${encodeURIComponent(fileId)}?userId=${encodeURIComponent(userId)}`
        }
      });
    }

    if (path === '/api/v1/downloads/list' && request.method === 'GET') {
      const userId = resolveOwnerUserId();
      if (!userId) return reply({ ok: true, userId: '', count: 0, files: [] });
      const res = await env.DB.prepare(
        `SELECT * FROM user_download_files WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 60`
      ).bind(userId).all();
      const rows = (res?.results || []).filter(row => !scopedPlan || membershipAllows(access, row.membership_band, row.membership_subject));
      return reply({
        ok: true,
        userId,
        count: rows.length,
        files: rows.map(r => formatDownloadRow(r, userId))
      });
    }

    const fileMatch = path.match(/^\/api\/v1\/downloads\/file\/([A-Za-z0-9_-]{4,64})$/);
    if (fileMatch) {
      const fileId = fileMatch[1];
      let bodyObj = {};
      if (request.method === 'DELETE' && (request.headers.get('Content-Type') || '').includes('application/json')) {
        try { bodyObj = await readJsonBody(request, 8192); } catch (_) {}
      }
      const userId = resolveOwnerUserId(bodyObj);
      if (!userId) return reply({ error: 'missing_user_id' }, 400);

      const row = await env.DB.prepare(
        `SELECT * FROM user_download_files WHERE file_id = ? AND user_id = ?`
      ).bind(fileId, userId).first();
      if (!row) return reply({ error: 'download_file_not_found', message: '未找到该文件或无权访问。' }, 404);

      if (request.method === 'GET') {
        checkScope(row.membership_band, row.membership_subject);
        if (!env.DOWNLOADS_BUCKET) return reply({ error: 'r2_not_configured' }, 503);
        const obj = await env.DOWNLOADS_BUCKET.get(row.r2_key);
        if (!obj) return reply({ error: 'r2_object_missing', message: '云端文件实体已不存在。' }, 404);
        const protectedFile = isPrivateStudentFileKey(row.r2_key);
        const payloadBody = protectedFile ? await readPrivateStudentFile(env, row.r2_key, obj)
          : obj.body !== undefined ? obj.body
          : (typeof obj.arrayBuffer === 'function' ? await obj.arrayBuffer() : obj);
        const contentLength = protectedFile ? payloadBody.byteLength : obj.size || row.file_size;
        const encoded = encodeURIComponent(row.file_name || 'document.docx');
        const asciiName = String(row.file_name || 'mingshi-document.docx').replace(/[^\x20-\x7E]/g, '_') || 'mingshi-document.docx';
        return new Response(payloadBody, {
          status: 200,
          headers: {
            'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'Content-Disposition': `attachment; filename="${asciiName.replace(/"/g, '')}"; filename*=UTF-8''${encoded}`,
            ...(contentLength ? { 'Content-Length': String(contentLength) } : {}),
            'Cache-Control': 'private, no-store',
            'X-Content-Type-Options': 'nosniff'
          }
        });
      }

      if (request.method === 'DELETE') {
        if (row.r2_key) {
          if (!env.DOWNLOADS_BUCKET) return reply({ error: 'r2_not_configured', message: '云端存储不可用，已保留下载记录。' }, 503);
          try {
            await env.DOWNLOADS_BUCKET.delete(row.r2_key);
            if (env.DOWNLOADS_BUCKET.head && await env.DOWNLOADS_BUCKET.head(row.r2_key)) {
              return reply({ error: 'archive_delete_pending', message: '云端文件尚未清理完成，已保留下载记录，请重试。' }, 503);
            }
          }
          catch { return reply({ error: 'archive_delete_failed', message: '未能删除云端文件，已保留下载记录，请重试。' }, 503); }
        }
        await env.DB.prepare(
          `DELETE FROM user_download_files WHERE file_id = ? AND user_id = ? AND r2_key = ?`
        ).bind(fileId, userId, row.r2_key).run();
        return reply({ ok: true, deleted: true, fileId });
      }
    }

    return reply({ error: 'downloads_route_not_found' }, 404);
  }

  // ==================== 高考英语四项强制过关包 & 主题辐射词汇反刍 & 四阶段面授讲义导出 ====================
  if (['/api/v1/english/daily-pass','/api/v1/english/radiation-review','/api/v1/english/lesson-handout-docx'].includes(path)) {
    const englishIdentity = await resolveAccessIdentity(request, env, url);
    if (englishIdentity?.role === 'student') {
      checkMembershipScope(await memberAccess(env.DB, englishIdentity), memberStage(englishIdentity, 'senior'), 'en');
    }
    if (!sameOrigin(request, url) && request.method !== 'GET') {
      return reply({ error: 'origin_not_allowed' }, 403);
    }
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const identity = await resolveAccessIdentity(request, env, url);
    const optRole = identity?.role;
    const isAdmin = optRole === 'admin';
    if (!identity && path.endsWith('/lesson-handout-docx')) return reply({error:'login_required'},401);
    if (optRole === 'student') enforceSceneScope(await loadSceneAccount(env.DB,identity.studentId),'senior','en',{oneSubject:true});
    const resolveSid = (obj = {}) => {
      if (identity && !isAdmin) return identity.studentId;
      const raw = String(
        obj.studentId
        || url.searchParams.get('studentId')
        || (optRole === 'admin' ? 'admin' : 'stu_v2_local')
      ).trim().slice(0, 64);
      return raw || 'stu_v2_local';
    };

    if (path === '/api/v1/english/daily-pass' && request.method === 'GET') {
      const dayType = String(url.searchParams.get('day') || 'A').toUpperCase() === 'B' ? 'B' : 'A';
      const studentId = optRole ? resolveSid() : '';
      const { results: enRows } = await env.DB.prepare(
        `SELECT q_id, manual_node_id, question_type, paper_year, paper_region, stem_text, en_study_json
           FROM question_bank
          WHERE stage = 'senior' AND subject_key = 'en'
            AND COALESCE(review_status, 'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
            AND COALESCE(manual_node_id, '') NOT LIKE 'senior_en_c26%'
            AND question_type NOT LIKE '%听力%'
          ORDER BY paper_year DESC, q_id LIMIT 25`
      ).all();
      let radiationWords = [];
      if (studentId) {
        const { results: poolRows } = await env.DB.prepare(
          'SELECT word, topic_label, meaning, collocation, source_qid FROM user_en_radiation_pool WHERE student_id = ? ORDER BY created_at DESC LIMIT 60'
        ).bind(studentId).all();
        radiationWords = poolRows || [];
      }
      return reply({ ok: true, ...buildEnglishDailyPassData(enRows || [], { dayType, radiationWords }) });
    }

    if (path === '/api/v1/english/radiation-review' && request.method === 'POST') {
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      const word = String(body.word || '').trim().slice(0, 80);
      if (!word) return reply({ error: 'missing_word', message: '缺少词汇参数。' }, 400);
      if (!identity) {
        return reply({ ok: true, saved: true, localOnly: true, word });
      }
      const studentId = resolveSid(body);
      await env.DB.prepare(
        `INSERT INTO user_en_radiation_pool (student_id, word, topic_label, meaning, collocation, source_qid)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(student_id, word) DO UPDATE SET
           topic_label = excluded.topic_label,
           meaning = excluded.meaning,
           collocation = excluded.collocation,
           source_qid = excluded.source_qid`
      ).bind(
        studentId,
        word,
        String(body.topicLabel || '').slice(0, 80),
        String(body.meaning || '').slice(0, 240),
        String(body.collocation || '').slice(0, 240),
        String(body.sourceQId || '').slice(0, 80)
      ).run();
      return reply({ ok: true, saved: true, word, studentId });
    }

    if (path === '/api/v1/english/lesson-handout-docx' && request.method === 'GET') {
      const stageNo = Number(url.searchParams.get('stage') || 1);
      const { results: enRows } = await env.DB.prepare(
        `SELECT q_id, manual_node_id, question_type, paper_year, paper_region, stem_text, en_study_json
           FROM question_bank
          WHERE stage = 'senior' AND subject_key = 'en'
            AND COALESCE(review_status, 'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
            AND COALESCE(manual_node_id, '') NOT LIKE 'senior_en_c26%'
          ORDER BY paper_year DESC, q_id LIMIT 25`
      ).all();
      const built = buildEnglishLessonHandoutDocx(stageNo, enRows || []);
      return replyDocx(built, built.fileName);
    }

    return reply({ error: 'english_route_not_found' }, 404);
  }

  // ==================== 实战四大场景增量闭环接口（零 AI 算力损耗 · 纯 D1 结构化直出） ====================
  if (path.startsWith('/api/v1/combat/')) {
    if (!sameOrigin(request, url) && request.method !== 'GET') {
      return reply({ error: 'origin_not_allowed' }, 403);
    }
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const identity = await resolveAccessIdentity(request, env, url);
    const optRole = identity?.role;
    const account = await loadSceneAccount(env.DB, identity?.studentId);
    const isAdmin = optRole === 'admin';
    const fullTime = account.sceneMode === 'full_time';
    const weekend = account.sceneMode === 'weekend_burst';
    const canUseFaceToFace = isAdmin || (Boolean(identity) && account.canUseFaceToFace);
    const sceneForbidden = () => reply({
      error: 'scene_not_allowed', message: '此功能向有面授课程的学员开放。'
    }, optRole ? 403 : 401);

    const resolveSid = (obj = {}) => {
      if (identity && !isAdmin) return identity.studentId;
      const raw = String(
        obj.studentId
        || url.searchParams.get('studentId')
        || (optRole === 'admin' ? 'admin' : 'stu_v2_local')
      ).trim().slice(0, 64);
      return raw || 'stu_v2_local';
    };
    const scoped = (stage, subjectKey, options) => {
      const scope = enforceSceneScope(!isAdmin && identity ? membershipScene(account, access ?? {}) : null, stage, subjectKey, options);
      checkScope(scope.stage, scope.subjectKey);
      return scope;
    };
    const adminScene = (body) => normalizeUserScene(body.learnerCategory || body.userScene || body.scene);
    const reportAccount = (body) => isAdmin && adminScene(body) ? sceneAccount({ user_scene:adminScene(body) }) : account;

    // 1. 访客 5 分钟极速测灯盘 & 学习效果自检（免登录）
    if (path === '/api/v1/combat/guest/junior-math-catalog' && request.method === 'GET') {
      const catalog = getPublicCatalogPayload().junior.math;
      const countRows = await env.DB.prepare(
        `SELECT manual_node_id, COUNT(*) AS total FROM question_bank
          WHERE stage = 'junior' AND subject_key = 'math' AND review_status = 'approved'
            AND manual_node_id LIKE 'junior_math_pep_%' GROUP BY manual_node_id`
      ).all();
      const nodeQuestionCounts = Object.fromEntries(countRows.results.map(row => [row.manual_node_id, {
        totalCount: Number(row.total), approvedCount: Number(row.total)
      }]));
      return reply({ ok: true, catalog, nodeQuestionCounts });
    }

    if (path === '/api/v1/combat/guest/quick-test' && request.method === 'GET') {
      const subjectKey = String(url.searchParams.get('subjectKey') || (weekend ? account.subjectKeys[0] : 'math') || '').trim();
      const count = Number(url.searchParams.get('count') || 6);
      const scope = scoped(url.searchParams.get('stage'),subjectKey,{bridge:true,oneSubject:true});
      const stage = scope.stage || 'senior';
      const targetScoreTier = Number(url.searchParams.get('targetScoreTier') || url.searchParams.get('targetScore') || 400);
      const data = await getGuestQuickTestQuestions(env.DB, { subjectKey, count, stage, targetScoreTier,allowedNodeIds:scope.allowedNodeIds });
      return reply({ ...data, ...(weekend ? { durationMinutes:15, learnerCategory:account.learnerCategory } : {}) });
    }

    if (path === '/api/v1/combat/guest/bind' && request.method === 'POST') {
      const ip = request.headers.get('CF-Connecting-IP');
      if (ip && env.PAPER_RATE_LIMITER) {
        const limit = await env.PAPER_RATE_LIMITER.limit({ key: `guest-profile:${ip}` });
        if (!limit.success) return reply({ error: 'profile_save_rate_limit', message: '提交过于频繁，请稍后重试。' }, 429);
      }
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      return reply(await saveGuestSceneProfile(env.DB, body, getGuestQuickTestQuestions,
        (studentId, timestamp) => prepareGuestFunnelLead(env, request, url, studentId, timestamp)), 201);
    }

    // 2. 访客免费预览 1 份示例《九维母题讲义》
    if (path === '/api/v1/combat/guest/sample-handout' && request.method === 'POST') {
      const body = await readJsonBody(request, MAX_SMALL_JSON).catch(() => ({}));
      const scope = scoped(body.stage,body.subjectKey,{bridge:true,oneSubject:true});
      const sample = await buildGuestSampleNineDimHandout(env.DB, { subjectKey:scope.subjectKey || 'math', stage:scope.stage,
        targetScoreTier:body.targetScoreTier, allowedNodeIds:scope.allowedNodeIds });
      return reply(sample);
    }

    // 3. 访客免费导出 1 份示例《九维母题讲义》Word (.docx)
    if (path === '/api/v1/combat/guest/sample-handout-docx' && request.method === 'POST') {
      const body = await readJsonBody(request, MAX_SMALL_JSON).catch(() => ({}));
      const scope = scoped(body.stage,body.subjectKey,{bridge:true,oneSubject:true});
      const sample = await buildGuestSampleNineDimHandout(env.DB, { subjectKey:scope.subjectKey || 'math', stage:scope.stage,
        targetScoreTier:body.targetScoreTier, allowedNodeIds:scope.allowedNodeIds });
      const built = buildGuestSampleNineDimDocx({ sample });
      return replyDocx(built, 'sample-handout.docx');
    }

    if (['/api/v1/combat/scene-handout/preview', '/api/v1/combat/scene-handout/docx'].includes(path) && request.method === 'POST') {
      if (!identity) return reply({ error: 'login_required', message: '请登录后查看学员讲义。' }, 401);
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      const studentId = resolveSid(body);
      const chosen = reportAccount(body);
      const { stage, subjectKey } = scoped(body.stage,body.subjectKey,{bridge:true,oneSubject:true,nodeIds:body.nodeIds});
      if (!isAdmin && fullTime) {
        const gate = await getDailyRuminationStatus(env.DB, { studentId, studyMode: 'full_time',stage:account.lockedStage });
        if (gate.required && !gate.unlocked) {
          return reply({ error: 'rumination_required', message: '请先完成今日反刍核验。' }, 403);
        }
      }
      const handout = await buildSceneHandoutData(env.DB, {
        scene: chosen.sceneMode, learnerCategory: chosen.learnerCategory, stage: stage || chosen.lockedStage,
        subjectKey: subjectKey || body.subjectKey, nodeIds: body.nodeIds, studentId, catalogStudy: body.catalogStudy === true
      });
      if (path.endsWith('/preview')) return reply({ ok: true, handout });
      const docx = buildSceneHandoutDocx({ handout });
      const lifetimeMember = !identity.trial && !identity.shared;
      const membership = lifetimeMember ? identity : await getMemberStatusAndAlerts(env.DB, { studentId, accessRole: null, includeAlerts: false });
      if (!isAdmin && chosen.sceneMode === 'online_member' && !membership.isMember && !lifetimeMember) {
        const trial = await env.DB.prepare('INSERT OR IGNORE INTO scene_handout_trials (student_id) VALUES (?)')
          .bind(studentId).run();
        if (!trial.meta?.changes) {
          return reply({ error: 'trial_handout_used', message: '免费试用讲义已导出，激活会员后可继续导出。' }, 403);
        }
      }
      await archiveSceneDocx(env, { studentId: isAdmin ? 'admin' : studentId, studentAlias: account.studentAlias, docx,
        membershipScope: scopedPlan ? { band: memberStage(memberIdentity, stage), subject: subjectKey } : null })
        .catch(err => console.warn('Scene handout archive failed', err.message));
      return replyDocx(docx);
    }

    if (path === '/api/v1/combat/wrong-book/variants' && request.method === 'POST') {
      if (!identity) return reply({ error: 'login_required' }, 401);
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      const subjectKey = String(body.subjectKey || '');
      const ids = [...new Set(Array.isArray(body.questionIds) ? body.questionIds.map(String) : [])].slice(0, 10);
      if (!ids.length || !subjectKey) return reply({ error: 'missing_questions', message: '请先勾选错题。' }, 400);
      const scope = scoped(body.stage,subjectKey,{bridge:true,oneSubject:true});
      const stage = scope.bankStage || 'senior';
      const nodeFilter = scope.allowedNodeIds ? ' AND manual_node_id IN (SELECT value FROM json_each(?))' : '';
      const nodeBindings = scope.allowedNodeIds ? [JSON.stringify(scope.allowedNodeIds)] : [];
      const { results: originals } = await env.DB.prepare(
        `SELECT q_id, manual_node_id, variant_of_id FROM question_bank q
           WHERE stage = ? AND subject_key = ? AND ${QBANK_USABLE_SQL} AND q_id IN (SELECT value FROM json_each(?))${nodeFilter}`
      ).bind(stage, subjectKey, JSON.stringify(ids), ...nodeBindings).all();
      const used = new Set(ids);
      const questions = [];
      const missingSources = ids.filter(id => !originals.some(row => row.q_id === id));
      for (const original of originals) {
        const { results } = await env.DB.prepare(
          `SELECT q_id FROM question_bank q
            WHERE stage = ? AND subject_key = ? AND length(trim(COALESCE(stem_text, ''))) > 7
              AND ${QBANK_USABLE_SQL}
              AND (variant_of_id = ? OR q_id = ? OR (manual_node_id <> '' AND manual_node_id = ?)
                   OR (variant_of_id <> '' AND variant_of_id = ?))${nodeFilter}
            ORDER BY CASE WHEN variant_of_id = ? THEN 0 ELSE 1 END, q_id LIMIT 16`
        ).bind(stage, subjectKey, original.q_id, original.variant_of_id || '',
          original.manual_node_id || '', original.variant_of_id || '', ...nodeBindings, original.q_id).all();
        const selected = results.filter(row => !used.has(row.q_id)).slice(0, 2);
        if (!selected.length) missingSources.push(original.q_id);
        for (const row of selected) used.add(row.q_id);
        questions.push(...selected.map(row => ({ ...row, sourceQId: original.q_id })));
      }
      const hydrated = await hydrateTaskQuestions(env.DB, questions.map(row => row.q_id));
      const byId = new Map(hydrated.map(question => [question.qId, question]));
      const practiceQuestions = questions.flatMap(row => {
        const question = byId.get(row.q_id);
        return question ? [{ ...question, sourceQId: row.sourceQId }] : [];
      });
      if (practiceQuestions.length && canArchiveForStudent(identity)) {
        const title = (SUBJECT_LABELS[subjectKey] || subjectKey) + ' · 同源变式巩固卷';
        const docx = buildGenericDocx({ title, profileName: account.studentAlias || '学员',
          sections: practiceQuestions.map((question, index) => ({
            heading: '第 ' + (index + 1) + ' 题',
            paragraphs: [question.stem, ...(Array.isArray(question.options) ? question.options.map(option =>
              typeof option === 'string' ? option : [option.label, option.text].filter(Boolean).join(' ')) : []),
            '作答：________________________']
          })).concat({ heading: '参考答案', paragraphs: practiceQuestions.map((question, index) =>
            (index + 1) + '. ' + (question.answer || '见题库解析')) }) });
        await archiveStudentFile(env, { ...docx, title, studentId: identity.studentId, subject: subjectKey, stage: scope.stage || stage,
          category: 'practice_paper', createdByRole: 'student', source: '同源练习生成' });
      }
      return reply({ ok: true, missingSources, questions: practiceQuestions });
    }

    // 4. 五科挖空背诵包（会员无限次，访客预览3条）
    if (path === '/api/v1/combat/recitation/pack' && request.method === 'GET') {
      const requestedSubject = String(url.searchParams.get('subjectKey') || 'all').trim();
      const subjectKey = weekend && requestedSubject !== 'all' ? scoped(null,requestedSubject,{oneSubject:true}).subjectKey : requestedSubject;
      const stage = scoped(url.searchParams.get('stage'),subjectKey).bankStage;
      const studentId = resolveSid();
      const mStatus = await getMemberStatusAndAlerts(env.DB, { studentId, accessRole: optRole, includeAlerts: false });
      const limit = Number(url.searchParams.get('limit') || 15);
      const pack = await getFiveSubjectRecitationPack(env.DB, {
        subjectKey,
        isMember: Boolean(mStatus.isMember || optRole),
        limit,
        offset: Number(url.searchParams.get('offset') || 0), allowedSubjects:weekend ? account.allowedSubjectKeys : null, stage
      });
      return reply(pack);
    }

    if (path === '/api/v1/combat/recitation/compendium-info' && request.method === 'GET') {
      const { results: counts } = await env.DB.prepare(
        `SELECT subject_key, subject_label, COUNT(*) AS cnt FROM recitation_items WHERE edition_tag='hubei_art_compendium_v1'
         GROUP BY subject_key, subject_label ORDER BY MIN(sort_order) ASC`
      ).all();
      const total = (counts || []).reduce((sum, r) => sum + Number(r.cnt || 0), 0);
      return reply({
        ok: true,
        total,
        subjects: counts || [],
        editions: [
          {
            docType: 'art_compendium_full',
            title: '艺考生五科核心必背合集（完整背诵版）',
            fileName: '艺考生五科核心必背合集（完整背诵版）.docx',
            r2Key: 'compendium/art-5subject-recitation-full.docx'
          },
          {
            docType: 'art_compendium_blank',
            title: '艺考生五科核心必背合集（挖空默写版）',
            fileName: '艺考生五科核心必背合集（挖空默写版）.docx',
            r2Key: 'compendium/art-5subject-recitation-blank.docx'
          }
        ]
      });
    }

    // 5. 会员状态与“单科红灯 > 15 且连续 7 天未消灯”线下进阶引导告警
    if (path === '/api/v1/combat/member/status' && request.method === 'GET') {
      const studentId = resolveSid();
      const status = await getMemberStatusAndAlerts(env.DB, {
        studentId: optRole ? studentId : '', userScene: account.user_scene,
        accessRole: identity?.trial || identity?.shared ? null : optRole
      });
      return reply(status);
    }

    // 6. 兑换线上自主提分会员激活码
    if (path === '/api/v1/combat/member/redeem' && request.method === 'POST') {
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      try {
        const studentId = identity && !identity.shared && !isAdmin
          ? identity.studentId
          : `stu_${crypto.randomUUID().replace(/-/g, '')}`;
        const res = await redeemMemberCode(env.DB, {
          code: body.code,
          studentId,
          studentAlias: body.studentAlias || '自主提分学员', upgradeTrial:Boolean(identity?.trial)
        });
        return reply({ ...res, ...await getSessionAccount(env, { role: 'student', studentId }) });
      } catch (err) {
        return reply({ ok: false, error: 'redeem_failed', message: err.message || '激活码兑换失败' }, err.status || 400);
      }
    }

    // 7. 模块一：学生端标记疑难红灯【呼叫老师讲解】
    if (path === '/api/v1/combat/help-request' && request.method === 'POST') {
      if (!canUseFaceToFace) return sceneForbidden();
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      const studentId = resolveSid(body);
      const subjectKey = String(body.subjectKey || 'math');
      const requestedNode = findManualNodeById(String(body.nodeId || ''));
      if (!isAdmin && account.lockedStage && requestedNode?.subjectKey !== subjectKey) {
        return reply({ error: 'subject_not_bound', message: '请选择当前已绑定学科的考点。' }, 403);
      }
      if (requestedNode) scoped(requestedNode.stage,subjectKey,{oneSubject:true});
      let profileId = String(body.profileId || '');
      if (profileId && !isAdmin) {
        const owner = await env.DB.prepare("SELECT student_id FROM art_student_profiles WHERE profile_id = ? AND is_demo = 0").bind(profileId).first();
        if (owner?.student_id !== studentId) return reply({ error: 'profile_not_found' }, 404);
      }
      if (!profileId) {
        const active = await env.DB.prepare("SELECT profile_id FROM art_student_profiles WHERE student_id = ? AND is_demo = 0 AND substr(profile_id,1,6) <> 'recit_' ORDER BY updated_at DESC LIMIT 1").bind(studentId).first();
        profileId = active?.profile_id || '';
      }
      const res = await submitTeacherHelpRequest(env.DB, {
        studentId,
        profileId,
        studentName: String(account.studentAlias || body.studentName || body.studentAlias || '学员'),
        studyMode: weekend ? 'part_time' : 'full_time',
        subjectKey,
        nodeId: body.nodeId,
        nodeTitle: body.nodeTitle || '',
        chapterTitle: body.chapterTitle || '',
        wrongQIds: body.wrongQIds || [],
        reasonTags: body.reasonTags || [],
        noteText: body.noteText || ''
      });
      return reply(res);
    }

    if (path === '/api/v1/combat/help-requests/my' && request.method === 'GET') {
      if (!canUseFaceToFace) return sceneForbidden();
      const studentId = resolveSid();
      const data = await getStudentHelpAndDispatches(env.DB, { studentId, onlyMine: !isAdmin });
      if (!isAdmin && account.lockedStage) {
        for (const key of ['requests', 'dispatches', 'secondReviewItems']) {
          data[key] = data[key].filter(entry => dispatchMatchesAccount(account,entry));
        }
      }
      data.classroomLights = (await getTeacherClassroomLights(env.DB, studentId)).filter(row =>
        isAdmin || matchesLearnerScope(account,row.stage,row.subjectKey,{oneSubject:true}));
      return reply(data);
    }

    // 8. 模块一：获取指定《面授攻坚讲义》详情 & Word (.docx) 下载
    const dispDocxMatch = path.match(/^\/api\/v1\/combat\/dispatch-handout\/([A-Za-z0-9_-]{4,64})\/docx$/);
    if (dispDocxMatch && request.method === 'GET') {
      if (!canUseFaceToFace) return sceneForbidden();
      const record = await getDispatchHandoutById(env.DB, dispDocxMatch[1]);
      if (record && !isAdmin && !dispatchMatchesAccount(account,record)) return sceneForbidden();
      const dispatch = isAdmin || !record ? record : scopeDispatchForAccount(record,identity.studentId,account);
      if (!dispatch) return reply({ error: 'dispatch_not_found', message: '未找到对应的面授攻坚讲义。' }, 404);
      const built = buildTeacherDispatchHandoutDocx({ dispatch });
      return replyDocx(built, 'dispatch-handout.docx');
    }

    const dispDetailMatch = path.match(/^\/api\/v1\/combat\/dispatch-handout\/([A-Za-z0-9_-]{4,64})$/);
    if (dispDetailMatch && request.method === 'GET') {
      if (!canUseFaceToFace) return sceneForbidden();
      const record = await getDispatchHandoutById(env.DB, dispDetailMatch[1]);
      if (record && !isAdmin && !dispatchMatchesAccount(account,record)) return sceneForbidden();
      const dispatch = isAdmin || !record ? record : scopeDispatchForAccount(record,identity.studentId,account);
      if (!dispatch) return reply({ error: 'dispatch_not_found', message: '未找到对应的面授攻坚讲义。' }, 404);
      return reply({ ok: true, dispatch });
    }

    // 9. 模块一：学生课后【变灯验收】提交（≥80%清除need_teacher并变灯，<80%归入待二次复盘）
    if (path === '/api/v1/combat/dispatch-acceptance/submit' && request.method === 'POST') {
      if (!canUseFaceToFace) return sceneForbidden();
      const body = await readJsonBody(request, MAX_BODY);
      const studentId = resolveSid(body);
      if (!isAdmin && body.studentId && body.studentId !== studentId) {
        return reply({ error: 'student_mismatch', message: '只能提交本人本轮的验收。' }, 403);
      }
      let allowedNodeIds;
      if (!isAdmin) {
        const dispatch = await getDispatchHandoutById(env.DB, body.dispatchId);
        if (!dispatch?.studentIds?.includes(studentId)) return reply({ error: 'dispatch_not_found' }, 404);
        if (!dispatchMatchesAccount(account,dispatch)) return sceneForbidden();
        allowedNodeIds = scopeDispatchForAccount(dispatch,studentId,account)?.nodeIds || [];
        if (dispatch.status === 'awaiting_lecture') {
          return reply({ error: 'lecture_pending', message: '授课老师确认面授完成后即可参加验收。' }, 409);
        }
      }
      const res = await submitDispatchAcceptance(env.DB, {
        dispatchId: body.dispatchId,
        roundId: body.roundId, submissionId: body.submissionId,
        studentId,
        studentName: String(body.studentName || body.studentAlias || '学员'),
        mode: body.mode || 'handwriting',
        answers: body.answers || [],
        onlyMine: !isAdmin, allowedNodeIds
      });
      return reply(res);
    }

    // 10. 模块二：目标分“战略弃考（灰灯锁定）”
    if (path === '/api/v1/combat/target-tier' && request.method === 'POST') {
      if (!identity) return reply({ error: 'login_required' }, 401);
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      const studentId = resolveSid(body);
      if (!isAdmin && await hasLockedStudentCalendar(env.DB,studentId)) {
        return reply({error:'target_locked',message:'已保存课表的目标须由教务审核调整。'},403);
      }
      if (!isAdmin) await ensureStudentRowForWallet(env.DB, studentId, account.studentAlias || '学员');
      const res = await applyTargetScoreTierLock(env.DB, {
        studentId,
        profileId: isAdmin ? String(body.profileId || '') : '',
        targetScoreTier: Number(body.targetScoreTier || 400),
        targetScore: body.targetScore,
        goalPlanning: body.goalPlanning,
        preventDecrease: !isAdmin
      });
      return reply(res);
    }

    // 11. 模块二：次日早读 15 分钟强制反刍状态与核验完成
    if (path === '/api/v1/combat/rumination/status' && request.method === 'GET') {
      if (!identity) return reply({ error: 'login_required' }, 401);
      const studentId = resolveSid();
      const studyMode = isAdmin ? 'full_time' : account.studyMode;
      const res = await getDailyRuminationStatus(env.DB, { studentId, studyMode,stage:account.lockedStage });
      return reply(res);
    }

    if (path === '/api/v1/combat/rumination/complete' && request.method === 'POST') {
      if (!identity) return reply({ error: 'login_required' }, 401);
      const body = await readJsonBody(request, MAX_BODY);
      const studentId = resolveSid(body);
      if (!isAdmin) {
        if (!fullTime) return sceneForbidden();
        const gate = await getDailyRuminationStatus(env.DB, { studentId, studyMode: 'full_time',stage:account.lockedStage });
        if (gate.unlocked) return reply(gate);
        const wrongTotal = gate.wrongQuestions.length;
        const recitTotal = gate.recitationClozeItems.length;
        if (!checkSceneRumination(gate, body.payload)) {
          return reply({ error: 'rumination_incomplete', message: '请完成全部原题重做与默写核验。' }, 400);
        }
        body.wrongQTotal = wrongTotal;
        body.recitTotal = recitTotal;
        body.wrongQPassed = wrongTotal;
        body.recitPassed = recitTotal;
      }
      const res = await completeDailyRumination(env.DB, {
        studentId,
        wrongQTotal: body.wrongQTotal,
        wrongQPassed: body.wrongQPassed,
        recitTotal: body.recitTotal,
        recitPassed: body.recitPassed,
        payload: body.payload || {}, stage:isAdmin ? body.stage : account.lockedStage
      });
      return reply(res);
    }

    if (path === '/api/v1/combat/family-report' || path.startsWith('/api/v1/combat/family-report/')) {
      if (!identity?.studentId) return reply({ error: 'login_required', message: '请登录学员账号后查看家长学情周报。' }, 401);
      if (isAdmin) return reply({ error: 'family_student_account_required', message: '家长周报记录由学员账号提交。' }, 403);
      const input = request.method === 'POST'
        ? await readJsonBody(request, MAX_SMALL_JSON) : { stage: url.searchParams.get('stage') };
      const { stage, allowedSubjects } = scoped(input?.stage);
      const reportStage = stage || account.stage || 'senior';
      if (!['junior', 'senior', 'art_culture'].includes(reportStage)) return reply({ error: 'invalid_stage' }, 400);
      const scope = { userId: identity.studentId, stage: reportStage, allowedSubjects, sceneMode: account.sceneMode,
        studentAlias: account.studentAlias, categoryLabel: account.categoryLabel, targetScoreTier: account.targetScoreTier };

      switch (request.method + ' ' + path) {
        case 'GET /api/v1/combat/family-report': {
          const { snapshots, tokens, ...report } = await loadFamilyReport(env.DB, scope);
          return reply({ ok: true, report });
        }
        case 'GET /api/v1/combat/family-report/phase-mocks':
          return reply({ ok: true, ...(await loadFamilyPhaseMocks(env.DB, scope)) });
        case 'POST /api/v1/combat/family-report/phase-mocks/self-check': {
          if(identity.role!=='student'||!identity.sessionAccount||identity.shared||identity.trial||
            identity.studentId!==input.studentId)return accountRoleDenied(reply);
          if(typeof input.subjectKey!=='string'||!Array.isArray(input.marks)||typeof input.expectedVersion!=='string'||
            Object.keys(input).some(k=>!['studentId','stage','subjectKey','checkpointId','expectedVersion','marks'].includes(k))||
            input.marks.some(m=>!m||typeof m.questionId!=='string'||!['right','wrong'].includes(m.selfMark)||
              Object.keys(m).some(k=>!['questionId','selfMark'].includes(k)))){
            return reply({error:'invalid_self_check',message:'请仅回填本人本卷的逐题自评。'},422);
          }
          const access=await memberAccess(env.DB,identity);
          if(!membershipAllows(access,memberStage(identity,reportStage),input.subjectKey))return membershipRequired(reply,access);
          scoped(reportStage,input.subjectKey,{oneSubject:true});
          const grade=await recordFamilyPhaseGrade(env.DB,scope,{
            checkpointId:input.checkpointId,subjectKey:input.subjectKey,expectedVersion:input.expectedVersion,
            grades:input.marks.map(m=>({questionId:m.questionId,isCorrect:m.selfMark==='right'}))
          });
          return reply({ok:true,pendingReview:true,grade},200,{'Cache-Control':'private, no-store'});
        }
        case 'POST /api/v1/combat/family-report/phase-mocks/grade':
          return reply({ ok: true, grade: await recordFamilyPhaseGrade(env.DB, scope, input) });
        case 'POST /api/v1/combat/family-report/acknowledge':
          return reply({ error: 'parent_account_required', message: '请登录独立家长账号，在家长交付中心确认签字。' }, 403);
        case 'POST /api/v1/combat/family-report/docx': {
          if (!env.DOWNLOADS_BUCKET) return reply({ error: 'downloads_unavailable', message: 'Word 周报下载暂不可用。' }, 503);
          const report = await loadFamilyReport(env.DB, scope);
          if (!report.hasLearningData) return reply({ error: 'family_report_empty', message: '保存学习计划或完成一次练习后即可导出周报。' }, 409);
          const docx = buildFamilyReportDocx(report);
          await archiveSceneDocx(env, { studentId: identity.studentId, studentAlias: report.alias, docx, fileType: 'family_weekly_report' });
          return replyDocx(docx);
        }
        default:
          return reply({ error: 'family_report_route_not_found' }, 404);
      }
    }

    // 12. 模块三：单次学习/消灯效果战报生成与读取
    if (path === '/api/v1/combat/battle-report/generate' && request.method === 'POST') {
      const body = await readJsonBody(request, MAX_BODY);
      if (!identity) return reply({ error: 'login_required', message: '请登录后生成学习战报。' }, 401);
      if (body.period || !isAdmin) {
        const chosen = reportAccount(body);
        const { stage, subjectKey, allowedSubjects } = scoped(body.stage,body.subjectKey,{oneSubject:true});
        const studyPlanForecast = await loadStudyPlanForecast(env.DB, {
          userId: resolveSid(body), stage:stage || chosen.lockedStage,
          subject: subjectKey === 'all' ? undefined : subjectKey, allowedSubjects
        }).catch(() => []);
        return reply(await buildSceneBattleReport(env.DB, {
          studentId: resolveSid(body), studentAlias: account.studentAlias || body.studentAlias,
          userScene:chosen.sceneMode, learnerCategory:chosen.learnerCategory, subjectKey:subjectKey || body.subjectKey,
          period: body.period, stage:stage || chosen.lockedStage, studyPlanForecast
        }));
      }
      const res = await saveBattleReport(env.DB, {
        studentId: resolveSid(body),
        studentAlias: body.studentAlias || '冲刺学员',
        subjectKey: body.subjectKey || 'all',
        subjectLabel: body.subjectLabel || '全科',
        beforeCounts: body.beforeCounts || {},
        afterCounts: body.afterCounts || {},
        masteredNodes: body.masteredNodes || [],
        estimatedGainMin: body.estimatedGainMin || 0,
        estimatedGainMax: body.estimatedGainMax || 0,
        remainingFocusTips: body.remainingFocusTips || [],
        summaryText: body.summaryText || ''
      });
      return reply(res);
    }

    const battleRepMatch = path.match(/^\/api\/v1\/combat\/battle-report\/([A-Za-z0-9_-]{4,64})$/);
    if (battleRepMatch && request.method === 'GET') {
      const report = await getBattleReportById(env.DB, battleRepMatch[1]);
      if (!report || (!isAdmin && (!identity || report.studentId !== identity.studentId))) {
        return reply({ error: 'battle_report_not_found' }, 404);
      }
      return reply({ ok: true, report });
    }

    // 13. 管理员 / 规划师专属后台路由（必须校验管理员权限）
    if (path.startsWith('/api/v1/combat/admin/')) {
      if (optRole !== 'admin') {
        return reply({
          error: 'admin_required',
          message: '请使用管理员密码登录后访问【按科聚合派单台 & 激活码管理台】。'
        }, 403);
      }

      if (path === '/api/v1/combat/admin/workbench' && request.method === 'GET') {
        return reply({ ok: true, ...(await loadAdminWorkbench(env.DB)) });
      }
      if (path === '/api/v1/combat/admin/lesson-assignment-status' && request.method === 'GET') {
        if (!identity?.sessionAccount) return reply({error:'admin_required'},403);
        return reply({ ok:true, available:await hasLessonAssignments(env.DB,identity) },200,{'Cache-Control':'private, no-store'});
      }
      if (path === '/api/v1/combat/admin/lesson-occupancy' && request.method === 'POST') {
        if (!sameOrigin(request,url)) return reply({error:'origin_not_allowed'},403);
        try {
          const result = await readSchoolBusy(env.DB,identity,await readJsonBody(request,MAX_SMALL_JSON));
          return reply(result,200,{'Cache-Control':'private, no-store'});
        } catch (error) {
          if (error.status) return reply({error:error.code,message:error.message},error.status);
          throw error;
        }
      }
      if (path === '/api/v1/combat/admin/lesson-reservations' && request.method === 'POST') {
        if (!sameOrigin(request,url)) return reply({error:'origin_not_allowed'},403);
        try {
          const input = await readJsonBody(request, MAX_SMALL_JSON);
          return reply(await writeLessonReservation(env.DB, identity, input, env.LESSON_BUSY));
        } catch (error) {
          const issue = translateReservationError(error);
          if (issue.status) return reply({ error:issue.code, message:issue.message },issue.status);
          throw error;
        }
      }
      if (path === '/api/v1/combat/admin/lesson-board' && request.method === 'GET') {
        const student = await lessonBoardStudent(env.DB,url.searchParams.get('studentId'));
        const stage = student.lockedStage || url.searchParams.get('stage') || student.stage || undefined;
        const [{plans},reviews] = await Promise.all([
          getDynamicStudyPlan(env.DB,{ userId:student.studentId,stage,allowedSubjects:student.allowedSubjects }),
          env.DB.prepare(`SELECT s.decision,s.signed_at,s.display_name,s.summary_json FROM parent_report_signatures s
            JOIN rbac_student_links l ON l.student_id=s.student_id AND l.parent_account_id=s.parent_account_id
            WHERE s.student_id=? AND s.kind='lag' ORDER BY s.signed_at DESC LIMIT 10`).bind(student.studentId).all()
            .catch(error => { if (/no such table/i.test(error.message)) return {results:[]}; throw error; })
        ]);
        const scheduled = plans.filter(plan => plan.delivery);
        const lessons = scheduled.flatMap(plan => plan.delivery.lessons).sort((a,b) => a.date.localeCompare(b.date) || a.lessonNumber-b.lessonNumber);
        const parentReviews = (reviews.results || []).flatMap(row => safeParseJsonArray(row.summary_json)
          .filter(lane => plans.some(plan => lane.planId === plan.planId && lane.revision === plan.revision))
          .map(lane => ({...lane,decision:row.decision,signedAt:row.signed_at,displayName:row.display_name})));
        const { membership, ...studentView } = student;
        const appointments = identity?.sessionAccount ? await listLessonReservations(env.DB,identity,{studentId:student.studentId}) : null;
        return reply({ ok:true,student:studentView,plans,lessons,parentReviews,appointments,summary:{...deliverySummary(lessons,appointments?.reservations),lessonCount:lessons.length,
          completedLessons:lessons.filter(lesson => lesson.status === 'done').length,
          nextLessonNumber:lessons.find(lesson => lesson.status !== 'done')?.lessonNumber || null} });
      }

      if (request.method === 'POST' && ['/api/v1/combat/admin/lesson-handout/preview',
        '/api/v1/combat/admin/lesson-handout/docx','/api/v1/combat/admin/lesson-complete'].includes(path)) {
        if (!sameOrigin(request,url)) return reply({error:'origin_not_allowed'},403);
        const body = await readJsonBody(request,MAX_SMALL_JSON);
        const student = await lessonBoardStudent(env.DB,body?.studentId);
        const scope = enforceSceneScope(student,body.stage || student.stage,body.subject || body.subjectKey);
        return await serveScoreLesson(env,path,{ ...body,userId:student.studentId,studentAlias:student.displayAlias,actorId:identity.accountId,lessonReader:env.LESSON_BUSY,
          stage:scope.stage,subject:scope.subjectKey,allowedSubjects:student.allowedSubjects,admin:true });
      }

      if (request.method === 'POST' && ['/api/v1/combat/admin/plan-manage','/api/v1/combat/admin/lessons/docx-batch'].includes(path)) {
        if (!sameOrigin(request,url)) return reply({error:'origin_not_allowed'},403);
        const body = await readJsonBody(request,MAX_SMALL_JSON);
        if (path.endsWith('/docx-batch')) {
          return adminLessonZip(env,await lessonBoardStudent(env.DB,body?.studentId),body);
        }
        return manageStudentPlan(env.DB,identity,body);
      }

      if (path === '/api/v1/combat/admin/dispatch-board' && request.method === 'GET') {
        const subjectKey = String(url.searchParams.get('subjectKey') || 'all').trim();
        const status = String(url.searchParams.get('status') || 'all').trim();
        const category = url.searchParams.get('category') || url.searchParams.get('learnerCategory') || url.searchParams.get('userScene') || 'all';
        const board = await getAdminRedDispatchBoard(env.DB, { subjectKey, status, category, requireScene: true });
        return reply(board);
      }

      if (path === '/api/v1/combat/admin/dispatch-handout' && request.method === 'POST') {
        const body = await readJsonBody(request, MAX_BODY);
        const genRes = await generateTeacherDispatchHandout(env.DB, {
          subjectKey: body.subjectKey || 'math',
          nodeIds: body.nodeIds || [],
          teacherName: body.teacherName || '授课老师',
          title: body.title || '',
          requireScene: true, category:body.category || body.learnerCategory || body.userScene
        });
        const dispatch = genRes.dispatch;
        const built = buildTeacherDispatchHandoutDocx({ dispatch });
        let docxFileId = '';

        if (env.DOWNLOADS_BUCKET && built?.bytes) {
          docxFileId = `dl_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
          const r2Key = `downloads/admin/${docxFileId}.docx`;
          await env.DOWNLOADS_BUCKET.put(r2Key, built.bytes, {
            httpMetadata: { contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
            customMetadata: { userId: 'admin', fileType: 'teacher_dispatch_handout', fileName: built.fileName }
          }).catch(() => {});
          await env.DB.prepare(
            `INSERT INTO user_download_files (
              file_id, user_id, profile_name, file_type, file_name, file_size, r2_key, created_at
            ) VALUES (?, 'admin', ?, 'teacher_dispatch_handout', ?, ?, ?, datetime('now'))`
          ).bind(
            docxFileId,
            String(built.profileName || '授课老师').slice(0, 64),
            String(built.fileName).slice(0, 160),
            Number(built.bytes.byteLength || 0),
            r2Key
          ).run().catch(() => {});
          await env.DB.prepare(
            `UPDATE teacher_dispatch_handouts SET docx_file_id = ? WHERE dispatch_id = ?`
          ).bind(docxFileId, dispatch.dispatchId).run().catch(() => {});
        }

        return reply({
          ok: true,
          dispatch: { ...dispatch, docxFileId },
          docxFileName: built.fileName,
          docxDownloadUrl: `/api/v1/combat/dispatch-handout/${encodeURIComponent(dispatch.dispatchId)}/docx`
        });
      }

      if (request.method === 'POST' && ['/api/v1/combat/admin/codes/generate', '/api/v1/combat/admin/codes/revoke'].includes(path)) {
        return reply({ error: 'legacy_codes_read_only', message: '旧访问码台账仅供查询，请使用会员等级与激活码管理。' }, 410);
      }

      if (path === '/api/v1/combat/admin/users' && request.method === 'GET') {
        return reply(await listSceneAccounts(env.DB, {
          query: url.searchParams.get('q'), offset: url.searchParams.get('offset'),
          category:url.searchParams.get('category') || url.searchParams.get('learnerCategory'),
          includeFamilyBinding: identity?.role === 'admin' && Boolean(identity.sessionAccount)
        }), 200, { 'Cache-Control': 'private, no-store' });
      }

      if (path === '/api/v1/combat/admin/users/update' && request.method === 'POST') {
        const body = await readJsonBody(request, MAX_SMALL_JSON);
        const target = body.targetScore == null ? null : Number(body.targetScore);
        if (target !== null && (!Number.isInteger(target) || target < 1 || target > 750)) {
          return reply({ error: 'invalid_target', message: '请输入 1–750 之间的整数目标分。' }, 400);
        }
        const result = await updateSceneAccount(env.DB, body);
        if (target !== null) {
          const tier = [300, 350, 400, 450, 520].find(value => value >= target) || 520;
          const updated = await applyTargetScoreTierLock(env.DB, {
            studentId: result.user.studentId, targetScoreTier: tier, targetScore: target
          });
          Object.assign(result.user, { targetScore: updated.targetScore, targetScoreTier: updated.targetScoreTier });
        }
        return reply(result);
      }

      if (path === '/api/v1/combat/admin/dispatch-mark-lectured' && request.method === 'POST') {
        const body = await readJsonBody(request, MAX_SMALL_JSON);
        const dispatchId = String(body.dispatchId || '');
        const result = await env.DB.prepare(
          `UPDATE teacher_dispatch_handouts SET status = 'lectured', updated_at = datetime('now')
            WHERE dispatch_id = ? AND status IN ('awaiting_lecture', 'dispatched', 'lectured')`
        ).bind(dispatchId).run();
        if (!result.meta?.changes) return reply({ error: 'dispatch_not_pending' }, 404);
        return reply({ ok: true, dispatchId, status: 'lectured' });
      }

      if (path === '/api/v1/combat/admin/codes/list' && request.method === 'GET') {
        const status = String(url.searchParams.get('status') || 'all').trim();
        const res = await listMemberCodes(env.DB, { status, legacyOnly: true });
        return reply({ ...res, codes: res.codes.map(({ code, ...row }) => ({ ...row, suffix: code.slice(-4), readOnly: true })) },
          200, { 'Cache-Control': 'private, no-store' });
      }

      return reply({ error: 'combat_admin_route_not_found' }, 404);
    }

    return reply({ error: 'combat_route_not_found' }, 404);
  }

  // 下方所有核心数据、地区线、目录树、亮灯/消灯引擎均受锁 1 保护：未验证授权码严禁访问
  if (!sameOrigin(request, url) && request.method !== 'GET') {
    return reply({ error: 'origin_not_allowed' }, 403);
  }
  const accessIdentity = await resolveAccessIdentity(request, env, url);
  const accessRole = accessIdentity?.role;
  if (!accessRole) {
    return reply({ error: 'unauthorized', message: '请先输入平台授权访问码解锁后台数据。' }, 401);
  }
  if (path.startsWith('/api/v1/admin/') && accessRole !== 'admin') {
    return reply({
      error: 'forbidden_admin_only',
      message: '权限不足：学员/家长访问码严禁调用管理员总控台接口。'
    }, 403);
  }
  const accessScope = async (stage,subject,options) => {
    const assigned = accessRole === 'admin' ? null : await loadSceneAccount(env.DB,accessIdentity.studentId);
    const scope = enforceSceneScope(membershipScene(assigned, access ?? {}), stage, subject, options);
    checkScope(scope.stage, scope.subjectKey);
    return scope;
  };
  const boundStudent = accessRole === 'student' && !accessIdentity.shared ? accessIdentity.studentId : '';
  const studentOwner = (requested, fallback = 'stu_default') => {
    const studentId = String(requested || '').trim().slice(0,64);
    if (boundStudent && studentId && studentId !== boundStudent) {
      throw Object.assign(new Error('当前账号只能访问自己的学员档案。'), { status:403, code:'student_not_owned' });
    }
    return boundStudent || studentId || fallback;
  };

  const aiService = createAiService(env);
  const requestId = request.headers.get('X-Request-Id') || crypto.randomUUID();
  const headerIdemKey = String(request.headers.get('X-Idempotency-Key') || '').trim();

function extractPoliticsQuestionMeta(row, politicsStudy = null) {
  const src = String(row.source_file_name || row.sourceFileName || '').trim();
  const stem = String(row.stem_text || row.stem || '');
  const nid = String(row.manual_node_id || row.manualNodeId || '');
  const yearMatch = src.match(/(20\d{2})/) || stem.match(/(20\d{2})\s*年/);
  const year = String(row.paper_year || (yearMatch ? yearMatch[1] : '') || '真题').trim();

  let paperType = String(row.paper_region || '').trim();
  if (!paperType) {
    if (/湖北/.test(src)) paperType = '湖北卷';
    else if (/湖南/.test(src)) paperType = '湖南卷';
    else if (/广东/.test(src)) paperType = '广东卷';
    else if (/山东/.test(src)) paperType = '山东卷';
    else if (/浙江/.test(src)) paperType = /1月/.test(src) ? '浙江1月卷' : (/6月/.test(src) ? '浙江6月卷' : '浙江卷');
    else if (/新课标/.test(src)) paperType = '新课标卷';
    else if (/江苏/.test(src)) paperType = '江苏卷';
    else if (/河北/.test(src)) paperType = '河北卷';
    else if (/北京/.test(src)) paperType = '北京卷';
    else if (/安徽/.test(src)) paperType = '安徽卷';
    else paperType = src.replace(/20\d{2}年?(?:普通高中学业水平选择性考试|全国普通高等学校招生统一考试)?(?:高考)?(?:思想政治|政治)?/g, '').replace(/[（()）\s]|解析卷|空白卷|\.(?:docx|pdf|json)$/gi, '').trim() || '高考真题卷';
  }

  const bookObj = findPoliticsBookByChapterOrNodeId(nid);
  const bookKey = bookObj?.key || '';
  const bookTitle = bookObj?.label || politicsStudy?.textbookTrace?.book || politicsStudy?.problemBreaking?.module || '统编版高中政治';
  return { year, paperType, bookKey, bookTitle };
}

function sumNodeStatsFromMap(map, nodeIds = []) {
  let totalCount = 0;
  let approvedCount = 0;
  let unreviewedCount = 0;
  let trainableCount = 0;
  for (const id of nodeIds) {
    const s = map[id];
    if (!s) continue;
    totalCount += s.totalCount;
    approvedCount += s.approvedCount;
    unreviewedCount += s.unreviewedCount;
    trainableCount += s.trainableCount ?? s.totalCount;
  }
  return { totalCount, approvedCount, unreviewedCount, trainableCount };
}

/**
 * 实时按 manual_node_id 聚合统计《考点过关手册》各节点有效可用题量（含已审核 + 待复核，严格排除无效/作废/听力题）
 */
async function loadManualNodeQuestionCounts(db, stageFilter = '', subjectFilter = '') {
  if (!db) return {};
  try {
    await ensureD1Tables(db);
    const clauses = [
      "q.review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')",
      "NOT (q.stage = 'senior' AND q.subject_key = 'politics' AND q.review_status != 'approved')",
      "q.question_type NOT LIKE '%听力%'",
      "q.manual_node_id IS NOT NULL",
      "q.manual_node_id != ''",
      "q.manual_node_id NOT LIKE 'senior_en_c26%'"
    ];
    const binds = [];
    if (stageFilter === 'junior' || stageFilter === 'senior') {
      clauses.push('q.stage = ?');
      binds.push(stageFilter);
    }
    if (subjectFilter) {
      clauses.push('q.subject_key = ?');
      binds.push(subjectFilter);
    }
    const sql = `
      SELECT q.manual_node_id,
             COUNT(*) AS total_count,
             SUM(CASE WHEN q.review_status = 'approved' THEN 1 ELSE 0 END) AS approved_count,
             SUM(CASE WHEN q.review_status = 'unreviewed' THEN 1 ELSE 0 END) AS unreviewed_count,
             SUM(CASE WHEN ${TRAINING_QUESTION_SQL} THEN 1 ELSE 0 END) AS trainable_count
      FROM question_bank q
      WHERE ${clauses.join(' AND ')}
      GROUP BY q.manual_node_id
    `;
    const res = binds.length ? await db.prepare(sql).bind(...binds).all() : await db.prepare(sql).all();
    const map = {};
    for (const r of (res?.results || [])) {
      const nid = String(r.manual_node_id || '').trim();
      if (!nid) continue;
      map[nid] = {
        totalCount: Number(r.total_count || 0),
        approvedCount: Number(r.approved_count || 0),
        unreviewedCount: Number(r.unreviewed_count || 0),
        trainableCount: Number(r.trainable_count || 0)
      };
    }

    // 为高考英语目录树题型讲次节点及全库总览节点聚合对应的整题组数量
    if ((!stageFilter || stageFilter === 'senior') && (!subjectFilter || subjectFilter === 'en')) {
      const allSeniorEnIds = Object.keys(map).filter(k => k.startsWith('senior_en_'));
      const allSeniorEnStat = sumNodeStatsFromMap(map, allSeniorEnIds);
      if (allSeniorEnStat.totalCount > 0) map.all_senior_en = allSeniorEnStat;

      const readingIds = ['senior_en_c36_i1', 'senior_en_c36_i2', 'senior_en_c36_i3', 'senior_en_c36_i4'];
      const readingStat = sumNodeStatsFromMap(map, readingIds);
      if (readingStat.totalCount > 0) {
        map.senior_en_reading_all = readingStat;
        for (let i = 1; i <= 4; i++) {
          const k = `senior_en_c27_i${i}`;
          if (!map[k]) map[k] = { ...readingStat };
        }
      }
      if (map.senior_en_c36_i5?.totalCount > 0) {
        for (let i = 1; i <= 5; i++) {
          const k = `senior_en_c28_i${i}`;
          if (!map[k]) map[k] = { ...map.senior_en_c36_i5 };
        }
      }
      if (map.senior_en_c36_i6?.totalCount > 0) {
        for (let i = 1; i <= 10; i++) {
          const k = `senior_en_c29_i${i}`;
          if (!map[k]) map[k] = { ...map.senior_en_c36_i6 };
        }
      }
      if (map.senior_en_c36_i7?.totalCount > 0) {
        for (let i = 1; i <= 3; i++) {
          const k = `senior_en_c30_i${i}`;
          if (!map[k]) map[k] = { ...map.senior_en_c36_i7 };
        }
      }
      const appliedStat = sumNodeStatsFromMap(map, SENIOR_EN_WRITING_APPLIED_NODES);
      if (appliedStat.totalCount > 0 && !map.senior_en_c34_i1) map.senior_en_c34_i1 = appliedStat;
      const contStat = sumNodeStatsFromMap(map, SENIOR_EN_WRITING_CONT_NODES);
      if (contStat.totalCount > 0 && !map.senior_en_c34_i6) map.senior_en_c34_i6 = contStat;
      const allWritingStat = sumNodeStatsFromMap(map, ['senior_en_c36_i8', ...SENIOR_EN_WRITING_APPLIED_NODES, ...SENIOR_EN_WRITING_CONT_NODES, 'senior_en_c34_i12']);
      if (allWritingStat.totalCount > 0 && !map.senior_en_c36_i8) map.senior_en_c36_i8 = allWritingStat;
    }

    // 为高中政治聚合全库总览及七册统编版教材节点题量
    if ((!stageFilter || stageFilter === 'senior') && (!subjectFilter || subjectFilter === 'politics')) {
      const allSeniorPolIds = Object.keys(map).filter(k => k.startsWith('senior_politics_c'));
      const allPolStat = sumNodeStatsFromMap(map, allSeniorPolIds);
      if (allPolStat.totalCount > 0) map.all_senior_politics = allPolStat;
      for (const bk of SENIOR_POLITICS_BOOK_GROUPS) {
        const bookNodeIds = allSeniorPolIds.filter(nid => bk.chapterIds.some(chId => nid.startsWith(`${chId}_`)));
        const bookStat = sumNodeStatsFromMap(map, bookNodeIds);
        if (bookStat.totalCount > 0) map[bk.nodeId] = bookStat;
      }
    }

    return map;
  } catch (_) {
    return {};
  }
}

  if (path === '/api/v1/bootstrap' && request.method === 'GET') {
    const nodeQuestionCounts = await loadManualNodeQuestionCounts(env.DB);
    return reply({
      studio: STUDIO_META,
      d1Enabled: Boolean(env.DB),
      thresholds: DEFAULT_TRAFFIC_THRESHOLDS,
      subjectOrder: SUBJECT_ORDER,
      catalog: getPublicCatalogPayload(),
      nodeQuestionCounts,
      regions: {
        zhongkao: ZHONGKAO_REGIONS,
        gaokaoProvinces: GAOKAO_PROVINCES,
        artProvinceFormulas: ART_PROVINCE_FORMULAS,
        artPresetRatios: ART_PRESET_RATIOS,
        artSchools: ART_SCHOOL_CUTOFFS
      }
    });
  }

  if (path === '/api/v1/manual/node-counts' && request.method === 'GET') {
    const stageFilter = String(url.searchParams.get('stage') || '').trim();
    const subjectFilter = String(url.searchParams.get('subjectKey') || '').trim();
    const nodeQuestionCounts = await loadManualNodeQuestionCounts(env.DB, stageFilter, subjectFilter);
    return reply({ nodeQuestionCounts });
  }

  if (path === '/api/v1/regions/schools' && request.method === 'POST') {
    const body = await readJsonBody(request);
    const { sprintSubType, province = '湖北省', city = '武汉市', track = '物理类' } = body;
    if (sprintSubType === 'zhongkao') {
      const p = ZHONGKAO_REGIONS[province];
      const c = p?.cities?.[city];
      return reply({
        province,
        city,
        localMaxScore: c?.localMaxScore || p?.defaultMax || 680,
        note: c?.note || '未收录县市请点击“AI 参考检索”或直接在下方手动修正总满分与录取线。',
        schools: c?.schools || []
      });
    }
    if (sprintSubType === 'gaokao_art') {
      const rule = ART_PROVINCE_FORMULAS[province] || ART_PROVINCE_FORMULAS['湖北省'];
      return reply({
        province,
        localMaxScore: rule.cultureMax,
        formula: rule,
        schools: ART_SCHOOL_CUTOFFS
      });
    }
    return reply(getGaokaoSchoolsFor(province, track));
  }

  if (path === '/api/v1/ai/cutoff-lookup' && request.method === 'POST') {
    const body = await readJsonBody(request);
    const { examType = 'zhongkao', province = '湖北省', city = '', schoolName = '', track = '物理类' } = body;
    if (typeof schoolName !== 'string' || !schoolName.trim()) {
      if (accessRole !== 'admin') return reply({error:'role_not_allowed',message:'请手动填写分数线。'},403);
      return reply({ error: 'missing_school', message: '请输入需查询的县市高中或高校名称。' }, 400);
    }

    // 优先检查内置数据库模糊命中
    if (examType === 'zhongkao') {
      const provObj = ZHONGKAO_REGIONS[province];
      const cityObj = provObj?.cities?.[city];
      const hit = (cityObj?.schools || []).find(s => s.name.includes(schoolName.trim()));
      if (hit) {
        return reply({
          ...hit,
          localMaxScore: cityObj.localMaxScore,
          source: 'builtin',
          needsReview: false,
          note: '命中平台内置地市参考录取线，您仍可在下方输入框自由修正。'
        });
      }
    }

    if (accessRole !== 'admin') return reply({error:'role_not_allowed',message:'未命中内置分数线，请手动填写。'},403);
    const defaultMax = examType === 'zhongkao'
      ? (ZHONGKAO_REGIONS[province]?.cities?.[city]?.localMaxScore || ZHONGKAO_REGIONS[province]?.defaultMax || 700)
      : (GAOKAO_PROVINCES[province]?.localMaxScore || 750);

    // 若统一 AI 服务启用，尝试温和检索估计参考线（公共可复用缓存 + OpenAI 优先 + Cloudflare 兜底）；始终保留手动修正
    if (aiService.isAvailable()) {
      try {
        const q = `请根据中国${province}${city}${examType === 'zhongkao' ? '中考' : '高考' + track}公开历年投档参考口径，估算“${schoolName}”近三年大概录取平均分及当地满分。只返回JSON：{"localMaxScore":${defaultMax},"avgCutoffScore":数字,"note":"一句说明"}。若不确定请按省级重点平均水平估算并在note标注需人工核对。`;
        const aiRes = await aiService.generate({
          requestId,
          endpoint: path,
          taskType: 'cutoff_lookup',
          role: accessRole,
          systemPrompt: '你是中国中高考升学参考助手。仅返回合法 JSON：{"localMaxScore":数字,"avgCutoffScore":数字,"note":"一句说明"}。',
          userText: q,
          maxOutputTokens: 256,
          temperature: 0.2,
          jsonMode: true,
          cacheScope: 'public',
          promptVersion: 'cutoff-v1',
          cacheKeyData: { examType, province, city, schoolName: schoolName.trim(), track },
          validateFn: (rawText) => {
            const m = String(rawText || '').match(/\{[\s\S]*\}/);
            if (!m) return { ok: false, reasons: ['未返回JSON'] };
            try {
              const parsed = JSON.parse(m[0]);
              return { ok: true, value: parsed };
            } catch (_) {
              return { ok: false, reasons: ['JSON解析失败'] };
            }
          },
          payloadSummary: { examType, province, city }
        });
        const parsed = aiRes.value;
        if (parsed && typeof parsed === 'object') {
          const maxS = Math.max(300, Math.min(1050, Number(parsed.localMaxScore) || defaultMax));
          const avgS = Math.max(200, Math.min(maxS, Number(parsed.avgCutoffScore) || Math.round(maxS * 0.85)));
          return reply({
            name: schoolName,
            localMaxScore: maxS,
            avg: avgS,
            y1: avgS - 4,
            y2: avgS,
            y3: avgS + 3,
            source: aiRes.cached ? 'ai_cached' : 'ai_estimated',
            needsReview: true,
            note: String(parsed.note || 'AI 公开口径参考估算，需人工复核并以目标校当年简章为准（支持下方随时手动修改）。')
          });
        }
      } catch (_) { /* fall back gracefully */ }
    }

    // 无 AI 或 AI 暂不可用时返回地区参考档位估值，不阻断建档
    const estAvg = Math.round(defaultMax * (/一中|实验|示范|重点|附中|大学/.test(schoolName) ? 0.86 : 0.76));
    return reply({
      name: schoolName,
      localMaxScore: defaultMax,
      avg: estAvg,
      y1: estAvg - 4,
      y2: estAvg,
      y3: estAvg + 3,
      source: 'tier_fallback',
      needsReview: true,
      note: '该县市/校未在本地库精确定位，已按地区同级参照比例预填，请结合当地实际在下方【当地考试总满分】与【目标校近三年平均线】手动修正。'
    });
  }

  if (path === '/api/v1/profile/calculate' && request.method === 'POST') {
    const profile = await readJsonBody(request);
    return reply({
      plan: calculateEnrollmentPlan(profile),
      artCalculation: profile.sprintSubType === 'gaokao_art' ? calculateArtCultureTarget({
        province: profile.province,
        preset: profile.artFormulaPreset,
        customCultureWeight: profile.artCultureWeight,
        customMajorWeight: profile.artMajorWeight,
        cultureMax: profile.localMaxScore,
        majorMax: profile.artMajorMax,
        majorScore: profile.artMajorScore,
        targetCombinedScore: profile.targetCutoffScore
      }) : null
    });
  }

  if (path === '/api/v1/progress/evaluate' && request.method === 'POST') {
    const body = await readJsonBody(request);
    const thresholds = DEFAULT_TRAFFIC_THRESHOLDS;
    if (body.nodeProgress) {
      const evaluated = computeTrafficLight(body.nodeProgress, thresholds);
      return reply({ evaluated });
    }
    if (body.stage && body.subjectKey) {
      const stats = summarizeSubjectStats(body.stage, body.subjectKey, body.progressMap || {}, thresholds);
      if (!stats) return reply({ error: 'invalid_subject' }, 400);
      return reply({ stats });
    }
    return reply({ error: 'invalid_payload' }, 400);
  }

  if (path === '/api/v1/packs/generate' && request.method === 'POST') {
    const body = await readJsonBody(request);
    const node = findManualNodeById(body.nodeId);
    if (!node) return reply({ error: 'node_not_found' }, 404);
    checkScope(node.stage, node.subjectKey);
    const pack = buildLightClearPack({
      node,
      progress: body.progress || {},
      thresholds: DEFAULT_TRAFFIC_THRESHOLDS
    });
    if (env.DB) {
      try {
        await ensureD1Tables(env.DB);
        const kbRows = await env.DB.prepare(
          'SELECT doc_id, kb_category, title, content_markdown FROM knowledge_base_docs WHERE manual_node_id = ? ORDER BY created_at DESC LIMIT 3'
        ).bind(node.nodeId).all();
        if (kbRows?.results?.length) {
          const customDocs = kbRows.results.map(d => ({
            docId: d.doc_id,
            kbCategory: `${d.kb_category} · 系统精编入库`,
            title: d.title,
            summary: String(d.content_markdown || '').slice(0, 140),
            checklist: String(d.content_markdown || '').split(/\n+/).filter(Boolean).slice(0, 4)
          }));
          pack.knowledgeDocs = [...customDocs, ...pack.knowledgeDocs];
        }
        const qRows = await env.DB.prepare(
          "SELECT q_id, difficulty, question_type, stem_text, options_json, answer_text, diagram_svg, COALESCE(image_url, '') AS image_url, review_status FROM question_bank WHERE manual_node_id = ? AND q_id NOT GLOB 'manual_*' AND review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening') ORDER BY created_at DESC LIMIT 3"
        ).bind(node.nodeId).all();
        if (qRows?.results?.length) {
          const customQs = qRows.results.map(reviewedBankQuestion).map(q => {
            let parsedOpts = [];
            try {
              parsedOpts = JSON.parse(q.options_json || '[]');
              if (!Array.isArray(parsedOpts)) parsedOpts = [];
            } catch (_) { parsedOpts = []; }
            return {
              qId: q.q_id,
              stage: node.stage,
              subjectKey: node.subjectKey,
              subjectLabel: node.subjectLabel,
              chapterTitle: node.chapterTitle || '',
              manualNodeTitle: node.title || '',
              difficulty: q.difficulty,
              type: `${q.question_type} · 系统精编真题`,
              prompt: q.stem_text,
              options: parsedOpts,
              diagramSvg: String(q.diagram_svg || ''),
              imageUrl: String(q.image_url || ''),
              reviewStatus: q.review_status || 'unreviewed',
              teacherReviewStatus: q.review_status || 'unreviewed',
              keyHint: `参考核对：${String(q.answer_text || '').slice(0, 80)}`
            };
          });
          pack.practiceQuestions = [...customQs, ...pack.practiceQuestions].slice(0, 4);
        }
      } catch (_) { /* keep default DeepTutor pack if D1 unavailable */ }
    }
    return reply({ pack });
  }

  // 《过关手册》节点 -> 对应题库分页下钻与难度/题型筛选查询（支持勾选组卷闭环 + 高考英语多维真题筛选）
  if (path === '/api/v1/manual/node-questions' && request.method === 'GET') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const nodeId = String(url.searchParams.get('nodeId') || '').trim();
    if (!nodeId) return reply({ error: 'missing_node_id' }, 400);
    const node = findManualNodeById(nodeId);
    if (!node) return reply({ error: 'node_not_found' }, 404);
    await accessScope(node.stage,node.subjectKey,{bridge:true,nodeId:node.nodeId});
    const trainingOnly = url.searchParams.get('trainingOnly') === '1';
    const hideAnswer = url.searchParams.get('hideAnswer') === '1';
    const sanitizeNodeQuestionItem = item => {
      const opts = Array.isArray(item.options) ? item.options : [];
      const obj = isQbankObjective({
        manual_node_id: item.manualNodeId,
        question_type: item.questionType,
        options: opts
      });
      const ansNorm = String(item.answer || '').normalize('NFKC').toUpperCase().replace(/[^A-Z]/g, '');
      const multi = opts.length > 0 && (/多选|多项/.test(String(item.questionType || '')) || ansNorm.length > 1);
      if (!hideAnswer) return { ...item, isObjective: obj, multipleChoice: multi };
      return {
        ...item,
        isObjective: obj,
        multipleChoice: multi,
        answer: '',
        analysis: '',
        enStudy: null,
        histStudy: null,
        politicsStudy: null,
        mathStudy: null,
        deepStudy: undefined
      };
    };

    const diffFilter = String(url.searchParams.get('difficulty') || 'all').trim();
    const typeFilter = String(url.searchParams.get('qtype') || url.searchParams.get('questionType') || 'all').trim();
    const yearFilter = String(url.searchParams.get('year') || 'all').trim();
    const paperTypeFilter = String(url.searchParams.get('paperType') || 'all').trim();
    const enCatFilter = String(url.searchParams.get('enCategory') || 'all').trim();
    const bookFilter = String(url.searchParams.get('bookFilter') || 'all').trim();
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const pageSize = Math.max(5, Math.min(80, Number(url.searchParams.get('pageSize') || url.searchParams.get('limit') || 20)));
    const offset = (page - 1) * pageSize;

    const isSeniorEn = !trainingOnly && node.stage === 'senior' && node.subjectKey === 'en';
    if (isSeniorEn) {
      const enBaseClauses = [
        "q_id NOT GLOB 'manual_*'",
        "stage = 'senior'",
        "subject_key = 'en'",
        "review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')",
        "question_type NOT LIKE '%听力%'",
        "(manual_node_id IS NULL OR manual_node_id NOT LIKE 'senior_en_c26%')"
      ];
      const enBinds = [];
      if (nodeId !== 'all_senior_en') {
        const relatedIds = resolveSeniorEnglishRelatedNodeIds(nodeId);
        const ph = relatedIds.map(() => '?').join(',');
        enBaseClauses.push(`manual_node_id IN (${ph})`);
        enBinds.push(...relatedIds);
      }

      const [qAllRes, kbRows] = await Promise.all([
        env.DB.prepare(
          `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type,
                  stem_text, options_json, answer_text, analysis_text,
                  COALESCE(diagram_svg, '') AS diagram_svg,
                  COALESCE(image_url, '') AS image_url,
                  COALESCE(paper_year, '') AS paper_year,
                  COALESCE(paper_region, '') AS paper_region,
                  COALESCE(en_study_json, '') AS en_study_json,
                  source_file_name, review_status, created_at
           FROM question_bank
           WHERE ${enBaseClauses.join(' AND ')}
           ORDER BY CASE WHEN review_status = 'approved' THEN 0 ELSE 1 END, created_at DESC`
        ).bind(...enBinds).all(),
        env.DB.prepare(
          `SELECT doc_id, kb_category, title, content_markdown, source_file_name
           FROM knowledge_base_docs
           WHERE manual_node_id = ?
           ORDER BY created_at DESC LIMIT 8`
        ).bind(nodeId).all().catch(() => ({ results: [] }))
      ]);

      const rawRows = qAllRes?.results || [];
      let overallTotal = 0;
      let approvedCount = 0;
      let unreviewedCount = 0;
      const countsByDiff = { '基础': 0, '中等': 0, '压轴': 0 };
      const countsByType = { '选择': 0, '填空': 0, '大题': 0 };
      const countsByEnCategory = {};
      const yearSet = new Set();
      const paperSet = new Set();

      const enrichedRows = rawRows.map(row => {
        let parsedOpts = [];
        try {
          parsedOpts = JSON.parse(row.options_json || '[]');
          if (!Array.isArray(parsedOpts)) parsedOpts = [];
        } catch (_) { parsedOpts = []; }
        let enStudy = null;
        if (row.en_study_json) {
          try { enStudy = JSON.parse(row.en_study_json); } catch (_) { enStudy = null; }
        }
        const meta = extractEnglishQuestionMeta(row, enStudy);
        overallTotal += 1;
        if (row.review_status === 'approved') approvedCount += 1;
        else unreviewedCount += 1;
        const d = row.difficulty === '中档' ? '中等' : (row.difficulty || '中等');
        if (countsByDiff[d] !== undefined) countsByDiff[d] += 1;
        const qt = String(row.question_type || '');
        if (!/非选/.test(qt) && /选|判断|完形|七选五|阅读理解/.test(qt)) countsByType['选择'] += 1;
        else if (/填空/.test(qt) && !/完形/.test(qt)) countsByType['填空'] += 1;
        else countsByType['大题'] += 1;

        if (meta.year) yearSet.add(meta.year);
        if (meta.paperType) paperSet.add(meta.paperType);
        countsByEnCategory[meta.enCategory] = (countsByEnCategory[meta.enCategory] || 0) + 1;

        const ownNode = row.manual_node_id ? findManualNodeById(row.manual_node_id) : null;
        return {
          qId: row.q_id,
          stage: row.stage,
          subjectKey: row.subject_key,
          subjectLabel: node.subjectLabel || '高考英语',
          chapterTitle: ownNode?.chapterTitle || node.chapterTitle || '',
          manualNodeId: row.manual_node_id,
          manualNodeTitle: ownNode?.title || node.title || '',
          difficulty: d,
          questionType: row.question_type || '解答',
          stem: row.stem_text || '',
          options: parsedOpts,
          answer: row.answer_text || '',
          analysis: row.analysis_text || '',
          enStudy,
          histStudy: null,
          diagramSvg: row.diagram_svg || '',
          imageUrl: row.image_url || '',
          sourceFileName: row.source_file_name || '',
          reviewStatus: row.review_status || 'unreviewed',
          meta
        };
      });

      const catRank = c => {
        const order = ['阅读理解A篇', '阅读理解B篇', '阅读理解C篇', '阅读理解D篇', '阅读理解', '七选五', '完形填空', '语法填空', '应用文写作', '读后续写'];
        const idx = order.findIndex(prefix => String(c || '').startsWith(prefix));
        return idx === -1 ? 99 : idx;
      };
      enrichedRows.sort((a, b) => {
        const yCmp = String(b.meta.year).localeCompare(String(a.meta.year));
        if (yCmp !== 0) return yCmp;
        const pCmp = String(a.meta.paperType).localeCompare(String(b.meta.paperType), 'zh-Hans-CN');
        if (pCmp !== 0) return pCmp;
        return catRank(a.meta.enCategory) - catRank(b.meta.enCategory);
      });

      const filtered = enrichedRows.filter(item => {
        if (diffFilter && diffFilter !== 'all' && item.difficulty !== (diffFilter === '中档' ? '中等' : diffFilter)) return false;
        if (typeFilter && typeFilter !== 'all' && !matchesEnglishCategoryFilter(item.meta, item, typeFilter)) return false;
        if (yearFilter && yearFilter !== 'all' && item.meta.year !== yearFilter) return false;
        if (paperTypeFilter && paperTypeFilter !== 'all' && item.meta.paperType !== paperTypeFilter) return false;
        if (enCatFilter && enCatFilter !== 'all') {
          if (enCatFilter === '阅读理解') {
            if (!item.meta.enCategory.startsWith('阅读理解')) return false;
          } else if (!item.meta.enCategory.startsWith(enCatFilter)) {
            return false;
          }
        }
        return true;
      });

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const pagedItems = filtered.slice(offset, offset + pageSize).map(sanitizeNodeQuestionItem);

      return reply({
        node: {
          nodeId: node.nodeId,
          stage: node.stage,
          subjectKey: node.subjectKey,
          subjectLabel: node.subjectLabel || '',
          chapterTitle: node.chapterTitle || '',
          title: node.title || '',
          difficultyTag: node.difficultyTag || ''
        },
        isSeniorEn: true,
        total,
        overallTotal,
        approvedCount,
        unreviewedCount,
        countsByDiff,
        countsByType,
        countsByEnCategory,
        availableYears: [...yearSet].sort((a, b) => b.localeCompare(a)),
        availablePaperTypes: [...paperSet].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN')),
        page,
        pageSize,
        totalPages,
        hasMore: page < totalPages,
        items: pagedItems,
        kbDocs: (kbRows?.results || []).map(d => ({
          docId: d.doc_id,
          kbCategory: d.kb_category,
          title: d.title,
          contentMarkdown: d.content_markdown,
          sourceFileName: d.source_file_name || ''
        }))
      });
    }

    const isSeniorPolitics = !trainingOnly && node.stage === 'senior' && node.subjectKey === 'politics';
    if (isSeniorPolitics) {
      const polBaseClauses = [
        "q_id NOT GLOB 'manual_*'",
        "stage = 'senior'",
        "subject_key = 'politics'",
        "review_status = 'approved'"
      ];
      const polBinds = [];
      if (nodeId === 'all_senior_politics') {
        // 全库七册真题
      } else if (Array.isArray(node.chapterIds) && node.chapterIds.length) {
        polBaseClauses.push('(' + node.chapterIds.map(() => 'manual_node_id LIKE ?').join(' OR ') + ')');
        for (const chId of node.chapterIds) polBinds.push(`${chId}_%`);
      } else {
        polBaseClauses.push('manual_node_id = ?');
        polBinds.push(nodeId);
      }

      const [qAllRes, kbRows] = await Promise.all([
        env.DB.prepare(
          `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type,
                  stem_text, options_json, answer_text, analysis_text,
                  COALESCE(diagram_svg, '') AS diagram_svg,
                  COALESCE(image_url, '') AS image_url,
                  COALESCE(paper_year, '') AS paper_year,
                  COALESCE(paper_region, '') AS paper_region,
                  COALESCE(politics_study_json, '') AS politics_study_json,
                  source_file_name, review_status, created_at
           FROM question_bank
           WHERE ${polBaseClauses.join(' AND ')}
           ORDER BY rowid ASC`
        ).bind(...polBinds).all(),
        env.DB.prepare(
          `SELECT doc_id, kb_category, title, content_markdown, source_file_name
           FROM knowledge_base_docs
           WHERE manual_node_id = ?
           ORDER BY created_at DESC LIMIT 8`
        ).bind(nodeId).all().catch(() => ({ results: [] }))
      ]);

      const rawRows = qAllRes?.results || [];
      let overallTotal = 0;
      let approvedCount = 0;
      let unreviewedCount = 0;
      const countsByDiff = { '基础': 0, '中等': 0, '压轴': 0 };
      const countsByType = { '选择': 0, '填空': 0, '大题': 0 };
      const yearSet = new Set();
      const paperSet = new Set();
      const bookSet = new Map();

      const enrichedRows = rawRows.map(row => {
        let parsedOpts = [];
        try {
          parsedOpts = JSON.parse(row.options_json || '[]');
          if (!Array.isArray(parsedOpts)) parsedOpts = [];
        } catch (_) { parsedOpts = []; }
        let politicsStudy = null;
        if (row.politics_study_json) {
          try { politicsStudy = JSON.parse(row.politics_study_json); } catch (_) { politicsStudy = null; }
        }
        const meta = extractPoliticsQuestionMeta(row, politicsStudy);
        overallTotal += 1;
        if (row.review_status === 'approved') approvedCount += 1;
        else unreviewedCount += 1;
        const d = row.difficulty === '中档' ? '中等' : (row.difficulty || '中等');
        if (countsByDiff[d] !== undefined) countsByDiff[d] += 1;
        const qt = String(row.question_type || '');
        if (!/非选/.test(qt) && /选|判断/.test(qt)) countsByType['选择'] += 1;
        else if (/填空/.test(qt)) countsByType['填空'] += 1;
        else countsByType['大题'] += 1;

        if (meta.year) yearSet.add(meta.year);
        if (meta.paperType) paperSet.add(meta.paperType);
        if (meta.bookKey && !bookSet.has(meta.bookKey)) bookSet.set(meta.bookKey, meta.bookTitle);

        const ownNode = row.manual_node_id ? findManualNodeById(row.manual_node_id) : null;
        const qNoMatch = String(row.stem_text || '').match(/^\s*(\d{1,2})\s*[.．、]/);
        return {
          qId: row.q_id,
          qNo: qNoMatch ? Number(qNoMatch[1]) : 999,
          stage: row.stage,
          subjectKey: row.subject_key,
          subjectLabel: node.subjectLabel || '高考政治',
          chapterTitle: ownNode?.chapterTitle || node.chapterTitle || '',
          manualNodeId: row.manual_node_id,
          manualNodeTitle: ownNode?.title || node.title || '',
          difficulty: d,
          questionType: row.question_type || '解答',
          stem: row.stem_text || '',
          options: parsedOpts,
          answer: row.answer_text || '',
          analysis: row.analysis_text || '',
          enStudy: null,
          histStudy: null,
          politicsStudy,
          diagramSvg: row.diagram_svg || '',
          imageUrl: row.image_url || '',
          sourceFileName: row.source_file_name || '',
          reviewStatus: row.review_status || 'approved',
          meta
        };
      });

      enrichedRows.sort((a, b) => {
        const yCmp = String(b.meta.year).localeCompare(String(a.meta.year));
        if (yCmp !== 0) return yCmp;
        const pCmp = String(a.meta.paperType).localeCompare(String(b.meta.paperType), 'zh-Hans-CN');
        if (pCmp !== 0) return pCmp;
        return a.qNo - b.qNo;
      });

      const filtered = enrichedRows.filter(item => {
        if (diffFilter && diffFilter !== 'all' && item.difficulty !== (diffFilter === '中档' ? '中等' : diffFilter)) return false;
        if (typeFilter && typeFilter !== 'all') {
          const qt = String(item.questionType || '');
          const isChoice = !/非选/.test(qt) && /选|判断/.test(qt);
          const isBlank = /填空/.test(qt);
          if (typeFilter === '选择' && !isChoice) return false;
          if (typeFilter === '填空' && !isBlank) return false;
          if ((typeFilter === '非选择题' || typeFilter === '非选择') && isChoice) return false;
          if ((typeFilter === '大题' || typeFilter === '解答') && (isChoice || isBlank)) return false;
        }
        if (yearFilter && yearFilter !== 'all' && item.meta.year !== yearFilter) return false;
        if (paperTypeFilter && paperTypeFilter !== 'all' && item.meta.paperType !== paperTypeFilter) return false;
        if (bookFilter && bookFilter !== 'all' && item.meta.bookKey !== bookFilter) return false;
        return true;
      });

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const pagedItems = filtered.slice(offset, offset + pageSize).map(sanitizeNodeQuestionItem);

      return reply({
        node: {
          nodeId: node.nodeId,
          stage: node.stage,
          subjectKey: node.subjectKey,
          subjectLabel: node.subjectLabel || '',
          chapterTitle: node.chapterTitle || '',
          title: node.title || '',
          difficultyTag: node.difficultyTag || ''
        },
        isSeniorPolitics: true,
        total,
        overallTotal,
        approvedCount,
        unreviewedCount,
        countsByDiff,
        countsByType,
        availableYears: [...yearSet].sort((a, b) => b.localeCompare(a)),
        availablePaperTypes: [...paperSet].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN')),
        availableBooks: SENIOR_POLITICS_BOOK_GROUPS
          .filter(bk => bookSet.has(bk.key))
          .map(bk => ({ key: bk.key, label: bk.label })),
        page,
        pageSize,
        totalPages,
        hasMore: page < totalPages,
        items: pagedItems,
        kbDocs: (kbRows?.results || []).map(d => ({
          docId: d.doc_id,
          kbCategory: d.kb_category,
          title: d.title,
          contentMarkdown: d.content_markdown,
          sourceFileName: d.source_file_name || ''
        }))
      });
    }

    const baseWhere = [
      'manual_node_id = ?',
      "q_id NOT GLOB 'manual_*'",
      "review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')"
    ];
    if (node.subjectKey === 'en') {
      baseWhere.push("question_type NOT LIKE '%听力%'");
    }
    const baseBinds = [nodeId];
    if (trainingOnly) {
      baseWhere.push('q.stage=? AND q.subject_key=?', TRAINING_QUESTION_SQL);
      baseBinds.push(node.stage, node.subjectKey);
    }

    // 先聚合本节点全量有效题目的状态/难度/题型分布，供抽屉头部筛选徽章使用
    const summaryRows = await env.DB.prepare(
      `SELECT difficulty, question_type, review_status
       FROM question_bank q
       WHERE ${baseWhere.join(' AND ')}`
    ).bind(...baseBinds).all();

    let overallTotal = 0;
    let approvedCount = 0;
    let unreviewedCount = 0;
    const countsByDiff = { '基础': 0, '中等': 0, '压轴': 0 };
    const countsByType = { '选择': 0, '填空': 0, '大题': 0 };
    for (const sr of (summaryRows?.results || [])) {
      overallTotal += 1;
      if (sr.review_status === 'approved') approvedCount += 1;
      else unreviewedCount += 1;
      const d = sr.difficulty === '中档' ? '中等' : (sr.difficulty || '中等');
      if (countsByDiff[d] !== undefined) countsByDiff[d] += 1;
      const qt = String(sr.question_type || '');
      if (!/非选/.test(qt) && /选|判断|完形|七选五/.test(qt)) countsByType['选择'] += 1;
      else if (/填空/.test(qt) && !/完形/.test(qt)) countsByType['填空'] += 1;
      else countsByType['大题'] += 1;
    }

    const filterWhere = [...baseWhere];
    const filterBinds = [...baseBinds];
    if (diffFilter && diffFilter !== 'all') {
      if (diffFilter === '中等') {
        filterWhere.push("difficulty IN ('中等', '中档')");
      } else {
        filterWhere.push('difficulty = ?');
        filterBinds.push(diffFilter);
      }
    }
    if (typeFilter && typeFilter !== 'all') {
      const qtSql = buildSqlQuestionTypeClause(typeFilter);
      if (qtSql) filterWhere.push(qtSql);
    }

    const totalRow = await env.DB.prepare(
      `SELECT COUNT(*) AS cnt FROM question_bank q WHERE ${filterWhere.join(' AND ')}`
    ).bind(...filterBinds).first();
    const total = Number(totalRow?.cnt || 0);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    const qRows = await env.DB.prepare(
      `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type,
              stem_text, options_json, answer_text, analysis_text,
              COALESCE(diagram_svg, '') AS diagram_svg,
              COALESCE(image_url, '') AS image_url,
              COALESCE(en_study_json, '') AS en_study_json,
              COALESCE(hist_study_json, '') AS hist_study_json,
              COALESCE(politics_study_json, '') AS politics_study_json,
              COALESCE(math_study_json, '') AS math_study_json,
              COALESCE(cn_study_json, '') AS cn_study_json, COALESCE(junior_study_json, '') AS junior_study_json,
              source_file_name, review_status, created_at, is_variant, variant_of_id
       FROM question_bank q
       WHERE ${filterWhere.join(' AND ')}
       ORDER BY CASE WHEN review_status = 'approved' THEN 0 ELSE 1 END, created_at DESC
       LIMIT ? OFFSET ?`
    ).bind(...filterBinds, pageSize, offset).all();

    const kbRows = await env.DB.prepare(
      `SELECT doc_id, kb_category, title, content_markdown, source_file_name
       FROM knowledge_base_docs
       WHERE manual_node_id = ?
       ORDER BY created_at DESC LIMIT 8`
    ).bind(nodeId).all().catch(() => ({ results: [] }));

    const items = (qRows?.results || []).map(reviewedBankQuestion).map(row => {
      let parsedOpts = [];
      try {
        parsedOpts = JSON.parse(row.options_json || '[]');
        if (!Array.isArray(parsedOpts)) parsedOpts = [];
      } catch (_) { parsedOpts = []; }
      let enStudy = null;
      if (row.en_study_json) {
        try { enStudy = JSON.parse(row.en_study_json); } catch (_) { enStudy = null; }
      }
      let histStudy = null;
      if (row.hist_study_json) {
        try { histStudy = JSON.parse(row.hist_study_json); } catch (_) { histStudy = null; }
      }
      let politicsStudy = null;
      if (row.politics_study_json) {
        try { politicsStudy = JSON.parse(row.politics_study_json); } catch (_) { politicsStudy = null; }
      }
      const mathStudy = parseStudyJson(row.math_study_json);
      return {
        qId: row.q_id,
        stage: row.stage,
        subjectKey: row.subject_key,
        subjectLabel: node.subjectLabel || row.subject_key,
        chapterTitle: node.chapterTitle || '',
        manualNodeId: row.manual_node_id,
        manualNodeTitle: node.title || '',
        difficulty: row.difficulty || '中等',
        questionType: row.question_type || '解答',
        stem: row.stem_text || '',
        options: parsedOpts,
        answer: row.answer_text || '',
        analysis: row.analysis_text || '',
        enStudy,
        histStudy,
        politicsStudy,
        mathStudy,
        ...(mathStudy || row.cn_study_json || row.junior_study_json ? { deepStudy: buildDeepStudyDigest(row) } : {}),
        isVariant:Boolean(row.is_variant), variantOfId:row.variant_of_id || '',
        diagramSvg: row.diagram_svg || '',
        imageUrl: row.image_url || '',
        sourceFileName: row.source_file_name || '',
        reviewStatus: row.review_status || 'unreviewed'
      };
    });

    return reply({
      node: {
        nodeId: node.nodeId,
        stage: node.stage,
        subjectKey: node.subjectKey,
        subjectLabel: node.subjectLabel || '',
        chapterTitle: node.chapterTitle || '',
        title: node.title || '',
        difficultyTag: node.difficultyTag || ''
      },
      total,
      overallTotal,
      approvedCount,
      unreviewedCount,
      countsByDiff,
      countsByType,
      page,
      pageSize,
      totalPages,
      hasMore: page < totalPages,
      items: items.map(sanitizeNodeQuestionItem),
      kbDocs: (kbRows?.results || []).map(d => ({
        docId: d.doc_id,
        kbCategory: d.kb_category,
        title: d.title,
        contentMarkdown: d.content_markdown,
        sourceFileName: d.source_file_name || ''
      }))
    });
  }

  // 精品讲义与经典题型展示区 + 输入知识点/题型自动反查年级与学科
  if (path === '/api/v1/knowledge/showcase' && request.method === 'GET') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);

    const grade = String(url.searchParams.get('grade') || 'all').trim();
    let stage = String(url.searchParams.get('stage') || 'all').trim();
    let subjectKey = String(url.searchParams.get('subjectKey') || 'all').trim();
    const kbCategory = String(url.searchParams.get('kbCategory') || 'all').trim();
    const keyword = String(url.searchParams.get('keyword') || '').trim();
    const autoApply = url.searchParams.get('autoApply') !== '0';
    const limit = Math.max(6, Math.min(48, Number(url.searchParams.get('limit') || 18)));

    if (grade !== 'all') {
      if (/七年级|八年级|九年级|初一|初二|初三|中考/.test(grade)) stage = 'junior';
      else if (/高一|高二|高三|高考/.test(grade)) stage = 'senior';
    }

    const reverseMatches = [];
    if (keyword) {
      const kwLower = keyword.toLowerCase();
      const terms = kwLower.split(/[\s,，、/]+/).filter(t => t.length >= 2);
      const inferGradeFromNode = (st, subj, chTitle, title) => {
        const txt = `${chTitle} ${title}`;
        if (st === 'junior') {
          if (/七年级|初一|有理数|整式|一元一次|相交线/.test(txt)) return '七年级';
          if (/八年级|初二|全等|轴对称|勾股|一次函数|力学|浮力|声现象|光现象/.test(txt)) return '八年级';
          return '九年级/中考';
        }
        if (/必修一|集合|不等式|函数概念|牛顿|匀变速/.test(txt)) return '高一';
        if (/选择性必修|选必|导数|圆锥曲线|磁场|电磁感应/.test(txt)) return '高二';
        return '高三/高考';
      };

      for (const st of ['junior', 'senior']) {
        if (stage !== 'all' && st !== stage) continue;
        const subjects = SUBJECT_ORDER[st] || [];
        for (const sMeta of subjects) {
          if (subjectKey !== 'all' && sMeta.key !== subjectKey) continue;
          const chapters = FULL_MANUAL_CATALOG?.[st]?.[sMeta.key]?.chapters || [];
          for (const ch of chapters) {
            for (const node of (ch.items || [])) {
              const hay = `${ch.title} ${node.title}`.toLowerCase();
              let score = 0;
              if (hay.includes(kwLower)) score += 20;
              for (const t of terms) {
                if (hay.includes(t)) score += 6 + t.length;
              }
              if (score > 0) {
                reverseMatches.push({
                  nodeId: node.nodeId,
                  stage: st,
                  gradeLabel: inferGradeFromNode(st, sMeta.key, ch.title, node.title),
                  subjectKey: sMeta.key,
                  subjectLabel: sMeta.label,
                  chapterTitle: ch.title,
                  title: node.title,
                  score
                });
              }
            }
          }
        }
      }
      reverseMatches.sort((a, b) => b.score - a.score);
    }

    const bestMatch = reverseMatches[0] || null;
    if (autoApply && bestMatch && (subjectKey === 'all' || stage === 'all')) {
      if (stage === 'all') stage = bestMatch.stage;
      if (subjectKey === 'all') subjectKey = bestMatch.subjectKey;
    }

    const kbWhere = ['1=1'];
    const kbBinds = [];
    if (stage === 'junior' || stage === 'senior') {
      kbWhere.push('stage = ?');
      kbBinds.push(stage);
    }
    if (subjectKey && subjectKey !== 'all') {
      kbWhere.push('subject_key = ?');
      kbBinds.push(subjectKey);
    }
    if (kbCategory && kbCategory !== 'all') {
      kbWhere.push('kb_category LIKE ?');
      kbBinds.push(`%${kbCategory}%`);
    }
    if (keyword) {
      kbWhere.push('(title LIKE ? OR content_markdown LIKE ? OR source_file_name LIKE ?)');
      kbBinds.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }

    let kbRes = await env.DB.prepare(
      `SELECT doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name, created_at
       FROM knowledge_base_docs
       WHERE ${kbWhere.join(' AND ')}
       ORDER BY LENGTH(content_markdown) DESC, created_at DESC LIMIT ?`
    ).bind(...kbBinds, limit).all();

    if ((kbRes?.results?.length || 0) === 0 && bestMatch) {
      const nodeIdsTop = reverseMatches.slice(0, 6).map(m => m.nodeId);
      const placeholders = nodeIdsTop.map(() => '?').join(',');
      kbRes = await env.DB.prepare(
        `SELECT doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name, created_at
         FROM knowledge_base_docs
         WHERE stage = ? AND subject_key = ?
         ORDER BY CASE WHEN manual_node_id IN (${placeholders}) THEN 0 ELSE 1 END, LENGTH(content_markdown) DESC
         LIMIT ?`
      ).bind(bestMatch.stage, bestMatch.subjectKey, ...nodeIdsTop, Math.min(12, limit)).all();
    }

    const qWhere = [
      "q_id NOT GLOB 'manual_*'",
      "review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')",
      "NOT (stage = 'senior' AND subject_key = 'politics' AND review_status != 'approved')",
      "question_type NOT LIKE '%听力%'",
      "(manual_node_id IS NULL OR manual_node_id NOT LIKE 'senior_en_c26%')"
    ];
    const qBinds = [];
    if (stage === 'junior' || stage === 'senior') {
      qWhere.push('stage = ?');
      qBinds.push(stage);
    }
    if (subjectKey && subjectKey !== 'all') {
      qWhere.push('subject_key = ?');
      qBinds.push(subjectKey);
    }
    if (keyword) {
      const matchedNodeIds = reverseMatches.slice(0, 5).map(m => m.nodeId);
      if (matchedNodeIds.length) {
        const ph = matchedNodeIds.map(() => '?').join(',');
        qWhere.push(`(stem_text LIKE ? OR analysis_text LIKE ? OR manual_node_id IN (${ph}))`);
        qBinds.push(`%${keyword}%`, `%${keyword}%`, ...matchedNodeIds);
      } else {
        qWhere.push('(stem_text LIKE ? OR analysis_text LIKE ?)');
        qBinds.push(`%${keyword}%`, `%${keyword}%`);
      }
    }

    const qRes = await env.DB.prepare(
      `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type,
              stem_text, options_json, answer_text, analysis_text,
              COALESCE(diagram_svg, '') AS diagram_svg,
              COALESCE(image_url, '') AS image_url,
              COALESCE(en_study_json, '') AS en_study_json,
              COALESCE(hist_study_json, '') AS hist_study_json,
              COALESCE(politics_study_json, '') AS politics_study_json,
              COALESCE(math_study_json, '') AS math_study_json,
              source_file_name, review_status
       FROM question_bank
       WHERE ${qWhere.join(' AND ')}
       ORDER BY CASE WHEN review_status = 'approved' THEN 0 ELSE 1 END, created_at DESC
       LIMIT ?`
    ).bind(...qBinds, Math.min(12, limit)).all();

    const kbDocs = (kbRes?.results || []).map(d => {
      const nodeInfo = d.manual_node_id ? findManualNodeById(d.manual_node_id) : null;
      return {
        docId: d.doc_id,
        stage: d.stage,
        subjectKey: d.subject_key,
        subjectLabel: nodeInfo?.subjectLabel || d.subject_key,
        manualNodeId: d.manual_node_id || '',
        chapterTitle: nodeInfo?.chapterTitle || '',
        manualNodeTitle: nodeInfo?.title || '',
        kbCategory: d.kb_category || '讲义',
        title: d.title || '',
        contentMarkdown: d.content_markdown || '',
        sourceFileName: d.source_file_name || ''
      };
    });

    const classicQuestions = (qRes?.results || []).map(reviewedBankQuestion).map(row => {
      const nodeInfo = row.manual_node_id ? findManualNodeById(row.manual_node_id) : null;
      let parsedOpts = [];
      try {
        parsedOpts = JSON.parse(row.options_json || '[]');
        if (!Array.isArray(parsedOpts)) parsedOpts = [];
      } catch (_) { parsedOpts = []; }
      let enStudy = null;
      if (row.en_study_json) {
        try { enStudy = JSON.parse(row.en_study_json); } catch (_) { enStudy = null; }
      }
      let histStudy = null;
      if (row.hist_study_json) {
        try { histStudy = JSON.parse(row.hist_study_json); } catch (_) { histStudy = null; }
      }
      let politicsStudy = null;
      if (row.politics_study_json) {
        try { politicsStudy = JSON.parse(row.politics_study_json); } catch (_) { politicsStudy = null; }
      }
      const mathStudy = parseStudyJson(row.math_study_json);
      return {
        qId: row.q_id,
        stage: row.stage,
        subjectKey: row.subject_key,
        subjectLabel: nodeInfo?.subjectLabel || row.subject_key,
        chapterTitle: nodeInfo?.chapterTitle || '',
        manualNodeId: row.manual_node_id || '',
        manualNodeTitle: nodeInfo?.title || '',
        difficulty: row.difficulty || '中等',
        questionType: row.question_type || '解答',
        stem: row.stem_text || '',
        options: parsedOpts,
        answer: row.answer_text || '',
        analysis: row.analysis_text || '',
        enStudy,
        histStudy,
        politicsStudy,
        mathStudy,
        diagramSvg: row.diagram_svg || '',
        imageUrl: row.image_url || '',
        sourceFileName: row.source_file_name || '',
        reviewStatus: row.review_status || 'unreviewed'
      };
    });

    return reply({
      appliedFilters: { stage, grade, subjectKey, kbCategory, keyword },
      reverseMatch: bestMatch,
      reverseSuggestions: reverseMatches.slice(0, 5),
      kbDocs,
      classicQuestions
    });
  }

  if (path === '/api/v1/report/generate' && request.method === 'POST') {
    const body = await readJsonBody(request);
    const profile = body.profile || {};
    const stats = body.stats || {};
    const plan = body.plan || calculateEnrollmentPlan(profile);
    const commentary = body.adminPolishedCommentary && body.adminPolishedCommentary.trim()
      ? body.adminPolishedCommentary.trim()
      : generateMasterCommentary({ profile, stats, plan });

    return reply({
      reportTitle: STUDIO_META.reportTitle,
      sealText: STUDIO_META.sealText,
      watermarkText: STUDIO_META.watermarkText,
      generatedAt: new Date().toISOString().slice(0, 10),
      commentary,
      plan
    });
  }

  // ==================== 二期核心：Cloudflare D1 云端永久存档与多设备同步 ====================
  if (path === '/api/v1/cloud/students' && request.method === 'GET') {
    if (!env.DB) return reply({ d1Enabled: false, students: [] });
    await ensureD1Tables(env.DB);
    const own = accessRole !== 'admin' && !accessIdentity.shared;
    const rows = await env.DB.prepare(
      `SELECT student_id, display_alias, stage, grade_label, enrollment_category,
              sprint_sub_type, province, city, target_school_name, target_cutoff_score,
              study_rhythm, cleared_red_count, updated_at
       FROM student_profiles ${own ? 'WHERE student_id = ?' : ''} ORDER BY updated_at DESC LIMIT 60`
    ).bind(...(own ? [accessIdentity.studentId] : [])).all();
    return reply({ d1Enabled: true, students: rows?.results || [] });
  }

  if (path === '/api/v1/cloud/student' && request.method === 'GET') {
    if (!env.DB) return reply({ error: 'd1_not_configured', message: '云端数据库未绑定。' }, 503);
    const studentId = accessRole !== 'admin' && !accessIdentity.shared ? accessIdentity.studentId
      : String(url.searchParams.get('studentId') || '').trim();
    if (!studentId) return reply({ error: 'missing_student_id' }, 400);
    await ensureD1Tables(env.DB);

    const row = await env.DB.prepare('SELECT * FROM student_profiles WHERE student_id = ?').bind(studentId).first();
    if (!row) return reply({ error: 'student_not_found', message: '未找到该云端学员档案。' }, 404);

    let fullState = {};
    try {
      fullState = JSON.parse(row.workspace_state_json || '{}');
    } catch (_) { fullState = {}; }

    const progRows = await env.DB.prepare(
      'SELECT node_id, planned_count, completed_count, wrong_count, explained_count, consecutive_wrong FROM student_manual_progress WHERE student_id = ?'
    ).bind(studentId).all();
    const dbProgress = {};
    for (const p of (progRows?.results || [])) {
      dbProgress[p.node_id] = {
        planned_count: p.planned_count,
        completed_count: p.completed_count,
        wrong_count: p.wrong_count,
        explained_count: p.explained_count,
        consecutive_wrong: p.consecutive_wrong
      };
    }

    const scoreRows = await env.DB.prepare(
      'SELECT exam_type, exam_name, exam_date, score_obtained, max_score, rank_note FROM school_exam_scores WHERE student_id = ? ORDER BY exam_date ASC, created_at ASC'
    ).bind(studentId).all();
    const dbScores = (scoreRows?.results || []).map(s => ({
      examType: s.exam_type,
      examName: s.exam_name,
      examDate: s.exam_date,
      totalScore: s.score_obtained,
      maxScore: s.max_score,
      rankNote: s.rank_note || ''
    }));

    const repRow = await env.DB.prepare(
      'SELECT admin_polished_commentary FROM planning_reports WHERE student_id = ? ORDER BY updated_at DESC LIMIT 1'
    ).bind(studentId).first();

    let tasks = [];
    try {
      tasks = JSON.parse(row.tasks_json || '[]');
    } catch (_) { tasks = []; }

    const mergedWorkspace = {
      ...fullState,
      studentId: row.student_id,
      wizardDone: true,
      manualStage: fullState.manualStage || row.stage || 'junior',
      manualSubject: fullState.manualSubject || 'math',
      profile: {
        ...(fullState.profile || {}),
        studentName: row.display_alias,
        grade: row.grade_label,
        stage: row.stage,
        enrollmentCategory: row.enrollment_category,
        sprintSubType: row.sprint_sub_type || 'zhongkao',
        growthSubType: row.growth_sub_type || 'advance',
        province: row.province,
        city: row.city || '',
        track: row.subject_track || '物理类',
        targetSchoolName: row.target_school_name || '',
        targetCutoffScore: row.target_cutoff_score ?? fullState.profile?.targetCutoffScore ?? 600,
        localMaxScore: row.local_max_score ?? fullState.profile?.localMaxScore ?? 680,
        baselineScore: row.baseline_score ?? fullState.profile?.baselineScore ?? 500,
        studyRhythm: row.study_rhythm || 'full_time',
        customCycleDays: row.custom_cycle_days || 1,
        availableHoursPerDay: row.available_hours_per_day || 6.5
      },
      progress: Object.keys(dbProgress).length > 0 ? dbProgress : (fullState.progress || {}),
      examScores: dbScores.length > 0 ? dbScores : (fullState.examScores || []),
      tasks: Array.isArray(tasks) && tasks.length > 0 ? tasks : (fullState.tasks || []),
      clearedRedCount: Number(row.cleared_red_count ?? fullState.clearedRedCount ?? 0),
      adminPolishedCommentary: repRow?.admin_polished_commentary || row.admin_commentary || fullState.adminPolishedCommentary || ''
    };

    return reply({
      studentId: row.student_id,
      updatedAt: row.updated_at,
      workspace: mergedWorkspace
    });
  }

  if (path === '/api/v1/cloud/student/save' && request.method === 'POST') {
    if (accessRole !== 'admin') return accountRoleDenied(reply);
    if (!env.DB) return reply({ error: 'd1_not_configured', message: '未绑定 Cloudflare D1 数据库。' }, 503);
    await ensureD1Tables(env.DB);
    const body = await readJsonBody(request, 2 * 1024 * 1024);
    const ws = body.workspace || {};
    const p = ws.profile || {};
    const studentId = accessRole !== 'admin' && !accessIdentity.shared ? accessIdentity.studentId
      : String(body.studentId || ws.studentId || `stu_${Date.now().toString(36)}`).trim().slice(0, 64);
    const alias = String(p.studentName || '新学员').trim().slice(0, 40);

    if (ws.v2State && typeof ws.v2State === 'object' && !Array.isArray(ws.v2State)) {
      const assigned = accessRole === 'admin' ? null : await loadSceneAccount(env.DB,accessIdentity.studentId);
      const stage = assigned?.lockedStage ? (assigned.lockedStage === 'junior' ? 'junior' : 'senior') : p.stage === 'junior' ? 'junior' : 'senior';
      const v2State = { ...ws.v2State };
      if (assigned?.lockedStage) {
        v2State.stage = assigned.lockedStage;
        v2State.studyMode = assigned.studyMode;
      }
      // The dedicated verification endpoint owns the daily unlock date.
      delete v2State.lastRuminationDate;
      if (accessRole !== 'admin') {
        delete v2State.goalPlanning;
        delete v2State.targetScoreTier;
      }
      const snapshot = {
        studentId, manualStage: stage, manualSubject: String(ws.manualSubject || 'math'), v2State
      };
      await env.DB.prepare(
        `INSERT INTO student_profiles
          (student_id, display_alias, stage, grade_label, enrollment_category, province, study_rhythm, workspace_state_json)
         VALUES (?, ?, ?, ?, 'graduation_sprint', ?, ?, ?)
         ON CONFLICT(student_id) DO UPDATE SET workspace_state_json = json_set(
           CASE WHEN json_valid(student_profiles.workspace_state_json) THEN student_profiles.workspace_state_json ELSE '{}' END,
           '$.studentId', excluded.student_id,
           '$.manualStage', json_extract(excluded.workspace_state_json, '$.manualStage'),
           '$.manualSubject', json_extract(excluded.workspace_state_json, '$.manualSubject'),
           '$.v2State', json_set(json_extract(excluded.workspace_state_json, '$.v2State'),
             '$.targetScoreTier', student_profiles.target_score_tier,
             '$.goalPlanning', json_extract(
               CASE WHEN json_valid(student_profiles.workspace_state_json) THEN student_profiles.workspace_state_json ELSE '{}' END,
               '$.v2State.goalPlanning'))),
           updated_at = datetime('now')`
      ).bind(studentId, alias, stage, String(p.grade || '高中'), String(p.province || '湖北省'),
        v2State.studyMode === 'full_time' ? 'full_time' : 'part_time', JSON.stringify(snapshot)).run();
      return reply({ saved: true, studentId, savedAt: new Date().toISOString() });
    }

    // The retired snapshot writer cleared progress and scores whenever either field was omitted.
    return reply({ error: 'legacy_profile_read_only', message: '旧版档案仅供查询。请刷新工作台后使用新版档案保存。' }, 410);
  }

  if (path === '/api/v1/cloud/student' && request.method === 'DELETE') {
    return reply({ error: 'student_delete_retired', message: '旧版删除入口已停用。请在教务学员档案中核对姓名后删除。' }, 410);
  }

  // ==================== 二期核心：自助与 AI 智能组卷中心（模块 3） ====================
  if (path === '/api/v1/exams/training-result' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    const body = await readJsonBody(request, 64 * 1024);
    return reply(await submitTrainingResult(env.DB, accessIdentity, body, accessScope));
  }

  if (path === '/api/v1/exams/assemble-manual' && request.method === 'POST') {
    const body = await readJsonBody(request);
    const examOwner = studentOwner(body.studentId, '');
    const scope = await accessScope(body.stage,body.subjectKey,{oneSubject:true});
    const stage = scope.bankStage || 'senior';
    const subjectKey = scope.subjectKey || 'math';
    const d1Questions = await loadApprovedD1Questions(env.DB, stage, subjectKey, body);
    const result = assembleManualExam({
      stage,
      gradeLabel: body.gradeLabel || '',
      subjectKey,
      selectedNodeIds: body.selectedNodeIds || [],
      selectedQuestionIds: Array.isArray(body.selectedQuestionIds) ? body.selectedQuestionIds : [],
      exactSelectedOnly: Boolean(body.exactSelectedOnly),
      counts: body.counts || { basic: 4, medium: 4, hard: 2 },
      typeCounts: body.typeCounts || null,
      examTitle: body.examTitle || '',
      durationMinutes: body.durationMinutes || 90,
      d1Questions
    });
    if (body.trainingOnly === true) {
      const eligible = new Set(body.selectedNodeIds || []);
      result.exam.questions = result.exam.questions.filter(q => q.sourceType === 'd1_bank' &&
        q.stage === stage && eligible.has(q.manualNodeId) && !q.isFallback && !q.needsBankReplenish);
      const numbered = new Map(result.exam.questions.map((q, i) => [q.no, { ...q, no:i + 1 }]));
      result.exam.questions = [...numbered.values()];
      result.exam.sections = result.exam.sections.flatMap(section => {
        const kept = section.questionNos.map(no => numbered.get(no)).filter(Boolean);
        return kept.length ? [{ ...section, questionNos:kept.map(q => q.no),
          subtotalScore:kept.reduce((sum,q) => sum + q.score, 0) }] : [];
      });
      result.exam.totalScore = result.exam.questions.reduce((total,q) => total + Number(q.score || q.defaultScore || 0), 0);
      for (const warning of result.insufficientWarnings) warning.message = '题量不足，仅计入可用真题。';
    }
    if (result.exam.questions.length) await saveGeneratedExamToD1(env.DB, result.exam, result.insufficientWarnings, examOwner);
    return reply(result);
  }

  if (path === '/api/v1/exams/assemble-ai' && request.method === 'POST') {
    const body = await readJsonBody(request);
    const examOwner = studentOwner(body.studentId, '');
    const promptText = String(body.promptText || '').trim();
    if (!promptText) {
      return reply({ error: 'missing_prompt', message: '请输入一句话组卷要求，例如“高二数学第一学期期中考试试卷，中等偏难”。' }, 400);
    }
    const fallbackStage = body.fallbackStage === 'junior' ? 'junior' : 'senior';
    const fallbackSubjectKey = String(body.fallbackSubjectKey || 'math');
    const preStage = /初|七|八|九|中考/.test(promptText) ? 'junior' : (/高|高考|选必/.test(promptText) ? 'senior' : fallbackStage);
    const subjLookup = [['数学', 'math'], ['物理', 'phys'], ['化学', 'chem'], ['语文', 'cn'], ['英语', 'en'], ['政治', 'politics'], ['道法', 'politics'], ['生物', 'bio'], ['历史', 'hist'], ['地理', 'geo']].find(([kw]) => promptText.includes(kw));
    const preSubj = subjLookup ? subjLookup[1] : fallbackSubjectKey;
    await accessScope(preStage,preSubj,{oneSubject:true});
    const d1Questions = await loadApprovedD1Questions(env.DB, preStage, preSubj);

    const result = await assembleAiExam({
      promptText,
      fallbackStage,
      fallbackSubjectKey,
      typeCounts: body.typeCounts || null,
      aiService: aiService.isAvailable() ? aiService : null,
      role: accessRole,
      requestId,
      d1Questions
    });
    checkScope(result.exam.stage, result.exam.subjectKey);
    await saveGeneratedExamToD1(env.DB, result.exam, result.insufficientWarnings, examOwner);
    return reply(result);
  }

  if (path === '/api/v1/exams/swap-question' && request.method === 'POST') {
    const body = await readJsonBody(request);
    const currentQuestion = body.currentQuestion;
    if (!currentQuestion) return reply({ error: 'missing_question' }, 400);
    const scope = await accessScope(body.stage,body.subjectKey || currentQuestion.subjectKey,{oneSubject:true});
    const stage = scope.bankStage || 'senior';
    const subjectKey = scope.subjectKey || 'math';
    const d1Questions = await loadApprovedD1Questions(env.DB, stage, subjectKey);
    const swapped = swapExamQuestion({
      stage,
      subjectKey,
      currentQuestion,
      excludeQuestionIds: body.excludeQuestionIds || [],
      d1Questions
    });

    if (body.examId && env.DB) {
      try {
        const row = await env.DB.prepare('SELECT exam_payload_json FROM generated_exams WHERE exam_id = ? AND (? = \'\' OR student_id = ?)')
          .bind(body.examId,boundStudent,boundStudent).first();
        if (row?.exam_payload_json) {
          const parsed = JSON.parse(row.exam_payload_json);
          if (Array.isArray(parsed.questions)) {
            const idx = parsed.questions.findIndex(q => q.qId === currentQuestion.qId && q.no === currentQuestion.no);
            if (idx >= 0) {
              parsed.questions[idx] = swapped;
              await env.DB.prepare(
                'UPDATE generated_exams SET question_ids_json = ?, exam_payload_json = ? WHERE exam_id = ? AND (? = \'\' OR student_id = ?)'
              ).bind(
                JSON.stringify(parsed.questions.map(q => q.qId)),
                JSON.stringify(parsed),
                body.examId,boundStudent,boundStudent
              ).run();
            }
          }
        }
      } catch (_) { /* ignore swap persistence failure */ }
    }

    return reply({ question: swapped });
  }

  if (path === '/api/v1/exams/list' && request.method === 'GET') {
    if (!env.DB) return reply({ exams: [] });
    await ensureD1Tables(env.DB);
    const rows = await env.DB.prepare(
      `SELECT exam_id, student_id, title, mode, stage, subject_key, grade_label, total_score, duration_minutes, created_at
        FROM generated_exams WHERE (?='' OR student_id=?) ORDER BY created_at DESC LIMIT 30`
    ).bind(boundStudent,boundStudent).all();
    return reply({ exams: (rows?.results || []).filter(row => !scopedPlan ||
      membershipAllows(access, memberStage(memberIdentity, row.stage), row.subject_key)) });
  }

  if (path === '/api/v1/exams/detail' && request.method === 'GET') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    const examId = String(url.searchParams.get('examId') || '').trim();
    if (!examId) return reply({ error: 'missing_exam_id' }, 400);
    await ensureD1Tables(env.DB);
    const row = await env.DB.prepare(`SELECT stage, subject_key, exam_payload_json, insufficient_warnings_json FROM generated_exams
      WHERE exam_id=? AND (?='' OR student_id=?)`).bind(examId,boundStudent,boundStudent).first();
    if (!row) return reply({ error: 'exam_not_found' }, 404);
    checkScope(row.stage, row.subject_key);
    return reply({
      exam: JSON.parse(row.exam_payload_json || '{}'),
      insufficientWarnings: JSON.parse(row.insufficient_warnings_json || '[]')
    });
  }

  // ==================== 三期模块 4：商业模式、积分钱包、分享裂变与提现 ====================
  if (path === '/api/v1/wallet/summary' && request.method === 'GET') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    const studentId = studentOwner(url.searchParams.get('studentId'));
    const alias = String(url.searchParams.get('alias') || '新学员').trim();
    const stu = await ensureStudentRowForWallet(env.DB, studentId, alias);

    const ledgerRes = await env.DB.prepare(
      'SELECT * FROM points_ledger WHERE student_id = ? ORDER BY created_at DESC LIMIT 40'
    ).bind(stu.student_id).all();

    const refRes = await env.DB.prepare(
      'SELECT * FROM referral_records WHERE inviter_student_id = ? ORDER BY created_at DESC LIMIT 30'
    ).bind(stu.student_id).all();

    const wdRes = await env.DB.prepare(
      'SELECT * FROM withdrawal_requests WHERE student_id = ? ORDER BY created_at DESC LIMIT 20'
    ).bind(stu.student_id).all();

    return reply({
      studentId: stu.student_id,
      displayAlias: stu.display_alias,
      pointsBalance: Number(stu.points_balance ?? 100),
      serviceMode: stu.service_mode || 'self_study',
      evalFrequency: stu.eval_frequency || 'biweekly',
      courseEnabled: Number(stu.course_enabled || 0) === 1,
      inviteCode: stu.invite_code,
      invitedByCode: stu.invited_by_code || '',
      rules: POINTS_RULES,
      ledger: ledgerRes?.results || [],
      referrals: refRes?.results || [],
      withdrawals: wdRes?.results || []
    });
  }

  if (path === '/api/v1/wallet/switch-mode' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    const body = await readJsonBody(request);
    const studentId = studentOwner(body.studentId);
    const mode = ['self_study', 'qa_tutoring', 'periodic_eval', 'enrolled_course'].includes(body.serviceMode)
      ? body.serviceMode : 'self_study';
    const evalFreq = ['weekly', 'biweekly', 'monthly'].includes(body.evalFrequency)
      ? body.evalFrequency : 'biweekly';

    const stu = await ensureStudentRowForWallet(env.DB, studentId);
    if (mode === 'enrolled_course' && Number(stu.course_enabled || 0) !== 1) {
      return reply({ error: 'course_not_enabled', message: '【报课模式】需由系统管理员在后台为您开通报课权限后启用。' }, 403);
    }

    await env.DB.prepare(
      `UPDATE student_profiles SET service_mode = ?, eval_frequency = ?, updated_at = datetime('now') WHERE student_id = ?`
    ).bind(mode, evalFreq, stu.student_id).run();

    return reply({ updated: true, serviceMode: mode, evalFrequency: evalFreq });
  }

  if (path === '/api/v1/wallet/consume' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    const body = await readJsonBody(request);
    const studentId = studentOwner(body.studentId);
    const stu = await ensureStudentRowForWallet(env.DB, studentId);
    const courseEnabled = Number(stu.course_enabled || 0) === 1;
    const kind = body.kind || 'self_study';

    let cost = 0;
    let actionType = 'self_study_deduct';
    let desc = '';

    if (kind === 'qa_tutoring') {
      // 报课模式“除答疑外全部畅享”，故答疑模式始终按功能费+年级系数+答疑时长扣积分
      const subMode = body.qaSubMode === 'full_package' ? 'full_package' : 'single_question';
      const gradeFactor = (body.gradeStage || stu.stage) === 'senior' ? POINTS_RULES.qa_tutoring.grade_factor.senior : POINTS_RULES.qa_tutoring.grade_factor.junior;
      const durationMin = Math.max(10, Math.min(180, Number(body.durationMinutes) || 20));
      const base = subMode === 'full_package' ? POINTS_RULES.qa_tutoring.full_package_base : POINTS_RULES.qa_tutoring.single_question_base;
      const extraBlocks = Math.max(0, Math.ceil((durationMin - 15) / 15));
      cost = Math.round((base + extraBlocks * POINTS_RULES.qa_tutoring.per_15min_extra) * gradeFactor);
      actionType = 'qa_deduct';
      desc = `答疑服务（${subMode === 'full_package' ? '全功能包干' : '主动提交错题答疑'} · ${(body.gradeStage || stu.stage) === 'senior' ? '高中' : '初中'} · ${durationMin}分钟）`;
    } else if (kind === 'periodic_eval') {
      cost = courseEnabled ? 0 : POINTS_RULES.periodic_eval.base_cost;
      actionType = 'periodic_eval_deduct';
      desc = `定期测评与规划分析课（${body.evalFrequency || stu.eval_frequency || 'biweekly'}${courseEnabled ? ' · 报课免积分' : ''}）`;
    } else {
      const modKey = body.moduleKey || 'kb_doc';
      const rawCost = POINTS_RULES.self_study[modKey] ?? 3;
      cost = courseEnabled ? 0 : rawCost;
      actionType = 'self_study_deduct';
      const labels = { kb_doc: '知识库讲义', light_pack: '消灯任务包', smart_exam: '智能组卷', report_export: '规划复盘报告' };
      desc = `自学模式消耗：${labels[modKey] || modKey}${courseEnabled ? '（报课权限免费畅享）' : ''}`;
    }

    const adj = await adjustStudentPoints(env.DB, stu.student_id, -cost, actionType, desc);

    // 消费自动向邀请人返佣（10%）
    let rebateAwarded = 0;
    if (cost > 0 && stu.invited_by_code) {
      const inviter = await env.DB.prepare('SELECT student_id FROM student_profiles WHERE invite_code = ?')
        .bind(stu.invited_by_code).first();
      if (inviter && inviter.student_id !== stu.student_id) {
        rebateAwarded = Math.max(1, Math.round(cost * POINTS_RULES.referral.consume_rebate_rate));
        await adjustStudentPoints(
          env.DB,
          inviter.student_id,
          rebateAwarded,
          'referral_bonus',
          `邀请好友【${stu.display_alias}】消费返利（10%）`
        );
        await env.DB.prepare(
          `INSERT INTO referral_records (ref_id, inviter_student_id, invitee_student_id, invite_code, reward_points, status)
           VALUES (?, ?, ?, ?, ?, 'consumed')`
        ).bind(`ref_${Date.now().toString(36)}`, inviter.student_id, stu.student_id, stu.invited_by_code, rebateAwarded).run();
      }
    }

    return reply({
      deducted: cost,
      balanceAfter: adj.balanceAfter,
      courseFreeApplied: courseEnabled && kind !== 'qa_tutoring',
      rebateAwarded,
      description: desc
    });
  }

  if (path === '/api/v1/wallet/referral-bind' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    const body = await readJsonBody(request);
    const studentId = studentOwner(body.studentId);
    const code = String(body.inviteCode || '').trim().toUpperCase();
    if (!code) return reply({ error: 'missing_code', message: '请输入好友分享的邀请码。' }, 400);

    const stu = await ensureStudentRowForWallet(env.DB, studentId);
    if (stu.invited_by_code) {
      return reply({ error: 'already_bound', message: `本账号已绑定邀请码（${stu.invited_by_code}），不可重复领取。` }, 400);
    }
    if (stu.invite_code === code) {
      return reply({ error: 'self_invite', message: '不能填写自己的邀请码。' }, 400);
    }

    const inviter = await env.DB.prepare('SELECT student_id, display_alias FROM student_profiles WHERE invite_code = ?').bind(code).first();
    if (!inviter) {
      return reply({ error: 'code_not_found', message: '未找到该邀请码，请核对后重试。' }, 404);
    }

    await env.DB.prepare('UPDATE student_profiles SET invited_by_code = ? WHERE student_id = ?').bind(code, stu.student_id).run();
    const invBonus = POINTS_RULES.referral.register_bonus;
    const welcomeBonus = POINTS_RULES.referral.invitee_welcome;

    await adjustStudentPoints(env.DB, inviter.student_id, invBonus, 'referral_bonus', `成功邀请新学员【${stu.display_alias}】注册奖励`);
    const myRes = await adjustStudentPoints(env.DB, stu.student_id, welcomeBonus, 'referral_bonus', `绑定好友邀请码（${code}）新人迎新礼包`);

    await env.DB.prepare(
      `INSERT INTO referral_records (ref_id, inviter_student_id, invitee_student_id, invite_code, reward_points, status)
       VALUES (?, ?, ?, ?, ?, 'registered')`
    ).bind(`ref_${Date.now().toString(36)}`, inviter.student_id, stu.student_id, code, invBonus).run();

    return reply({
      bound: true,
      inviterName: inviter.display_alias,
      inviterBonus: invBonus,
      welcomeBonus,
      balanceAfter: myRes.balanceAfter
    });
  }

  if (path === '/api/v1/wallet/withdraw-request' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    const body = await readJsonBody(request);
    const studentId = studentOwner(body.studentId);
    const pts = Math.floor(Number(body.pointsAmount) || 0);
    const accountInfo = String(body.accountNote || '').trim().slice(0, 80);

    if (body.rulesAccepted !== true) {
      return reply({ error: 'rules_required', message: '请先阅读并勾选《积分与奖励规则》（含未成年人监护提示）。' }, 400);
    }
    if (pts < POINTS_RULES.withdrawal.min_points) {
      return reply({ error: 'below_minimum', message: `满 ${POINTS_RULES.withdrawal.min_points} 积分方可发起现金提现。` }, 400);
    }
    if (!accountInfo) {
      return reply({ error: 'missing_account', message: '请填写收款微信或支付宝联系方式以便管理员核对打款。' }, 400);
    }

    const stu = await ensureStudentRowForWallet(env.DB, studentId);
    const cashYuan = Number((pts * POINTS_RULES.withdrawal.yuan_per_point).toFixed(2));
    const adj = await adjustStudentPoints(env.DB, stu.student_id, -pts, 'withdraw_freeze', `申请现金提现冻结 ${pts} 积分（约 ¥${cashYuan}）`);

    const wid = `wd_${Date.now().toString(36)}`;
    await env.DB.prepare(
      `INSERT INTO withdrawal_requests (
        withdraw_id, student_id, points_amount, cash_yuan, rules_accepted,
        guardian_confirmed, audit_status, admin_note
      ) VALUES (?, ?, ?, ?, 1, 1, 'pending', ?)`
    ).bind(wid, stu.student_id, pts, cashYuan, `收款方式：${accountInfo}`).run();

    return reply({
      submitted: true,
      withdrawId: wid,
      pointsAmount: pts,
      cashYuan,
      balanceAfter: adj.balanceAfter
    });
  }

  // 轻量打卡/报告里程碑一键分享领积分（每日限领 3 次防刷）
  if (path === '/api/v1/wallet/share-reward' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    const body = await readJsonBody(request);
    const studentId = studentOwner(body.studentId);
    const triggerType = ['light_clear', 'report_generated', 'manual_share'].includes(body.triggerType)
      ? body.triggerType : 'manual_share';
    const contextLabel = String(body.contextLabel || '').trim().slice(0, 48);
    const stu = await ensureStudentRowForWallet(env.DB, studentId);

    const todayCntRow = await env.DB.prepare(
      `SELECT COUNT(*) AS cnt FROM points_ledger
       WHERE student_id = ? AND action_type = 'share_reward' AND date(created_at) = date('now')`
    ).bind(stu.student_id).first().catch(() => ({ cnt: 0 }));

    if (Number(todayCntRow?.cnt || 0) >= 3) {
      return reply({
        awarded: 0,
        capped: true,
        balanceAfter: Number(stu.points_balance ?? 100),
        inviteCode: stu.invite_code,
        message: '今日分享奖励已达上限（3 次/天），好友通过您的链接注册仍可再赚 +20 积分与 10% 返利！'
      });
    }

    const rewardPts = POINTS_RULES.milestones.light_clear_share || 15;
    const tagMap = {
      light_clear: '完成学习打卡熄灯并分享战果',
      report_generated: '生成学情诊断报告并一键分享',
      manual_share: '主动分享考点消灯专属学习档案'
    };
    const desc = `${tagMap[triggerType]}${contextLabel ? `（${contextLabel}）` : ''}`;
    const adj = await adjustStudentPoints(env.DB, stu.student_id, rewardPts, 'share_reward', desc);

    return reply({
      awarded: rewardPts,
      capped: false,
      balanceAfter: adj.balanceAfter,
      inviteCode: stu.invite_code,
      message: `🎉 一键分享成功！+${rewardPts} 积分已实时计入钱包。`
    });
  }

  // 积分权益兑换：组队解锁精品讲义 / 兑换奶茶券
  if (path === '/api/v1/wallet/redeem-perk' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    const body = await readJsonBody(request);
    const studentId = studentOwner(body.studentId);
    const perkKey = body.perkKey === 'team_unlock_kb' ? 'team_unlock_kb' : 'milk_tea_voucher';
    const stu = await ensureStudentRowForWallet(env.DB, studentId);
    const courseEnabled = Number(stu.course_enabled || 0) === 1;

    if (perkKey === 'team_unlock_kb') {
      const refCntRow = await env.DB.prepare(
        'SELECT COUNT(*) AS cnt FROM referral_records WHERE inviter_student_id = ?'
      ).bind(stu.student_id).first().catch(() => ({ cnt: 0 }));
      const hasTeamMember = Number(refCntRow?.cnt || 0) >= 1;
      const cost = (courseEnabled || hasTeamMember) ? 0 : (POINTS_RULES.milestones.team_unlock_cost || 20);
      const desc = hasTeamMember
        ? '组队权益生效：已成功邀请好友，0 积分免费解锁全科精品讲义包'
        : (courseEnabled ? '报课特权生效：0 积分解锁精品讲义包' : `积分兑换【全科精品讲义包解锁特权】（-${cost} 积分）`);
      const adj = await adjustStudentPoints(env.DB, stu.student_id, -cost, 'redeem_kb_unlock', desc);
      return reply({
        redeemed: true,
        perkKey,
        cost,
        teamFree: hasTeamMember || courseEnabled,
        balanceAfter: adj.balanceAfter,
        message: hasTeamMember
          ? '🎊 已激活【组队成功 0 积分免费解锁】特权！全站精品讲义与高频错因手册已为您敞开。'
          : `✅ 已成功解锁精品讲义权限（扣除 ${cost} 积分）。邀请 1 位好友组队还可享受后续讲义长期 0 分畅读！`
      });
    }

    const teaCost = POINTS_RULES.milestones.milk_tea_voucher_cost || 120;
    const contactNote = String(body.contactNote || '').trim().slice(0, 60) || `学员 ${stu.display_alias}`;
    const adj = await adjustStudentPoints(
      env.DB,
      stu.student_id,
      -teaCost,
      'redeem_milk_tea',
      `兑换【学习鼓励·饮品奶茶电子券】（-${teaCost} 积分 · ${contactNote}）`
    );
    const wid = `tea_${Date.now().toString(36)}`;
    await env.DB.prepare(
      `INSERT INTO withdrawal_requests (
        withdraw_id, student_id, points_amount, cash_yuan, rules_accepted,
        guardian_confirmed, audit_status, admin_note
      ) VALUES (?, ?, ?, 0, 1, 1, 'pending', ?)`
    ).bind(wid, stu.student_id, teaCost, `[奶茶券兑换] 瑞幸/霸王茶姬电子券 · ${contactNote}`).run();

    return reply({
      redeemed: true,
      perkKey: 'milk_tea_voucher',
      voucherId: wid,
      cost: teaCost,
      balanceAfter: adj.balanceAfter,
      message: `🧋 兑换申请已提交（编号 ${wid}）！扣除 ${teaCost} 积分，系统管理员审核后将为您发放饮品兑换码。`
    });
  }

  // ==================== 模块 5：学生个人学习笔记存储（词汇微讲义一键收藏/去重/列表） ====================
  if ((path === '/api/notes/save' || path === '/api/v1/notes/save') && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const body = await readJsonBody(request, 256 * 1024);
    const studentId = studentOwner(body.studentId || body.student_id);
    const subject = String(body.subject || 'en').trim().slice(0, 24);
    const sourceQuestionId = String(body.sourceQuestionId || body.source_question_id || '').trim().slice(0, 96);
    const noteType = String(body.noteType || body.note_type || 'vocab_handout').trim().slice(0, 32);
    if (noteType === 'sprint_pending' || subject === 'sprint_pending') return reply({error:'reserved_note_type'},403);
    if (noteType === 'geo_card' || noteType === 'wrong_question') {
      if (subject !== 'geo' && !((subject === 'hist' || subject === 'en' || subject === 'politics') && noteType === 'wrong_question')) {
        return reply({ error: 'invalid_card_subject' }, 400);
      }
      return saveBankQuestionNote(env.DB, studentId, sourceQuestionId, subject, noteType);
    }
    const title = String(body.title || (subject === 'en' ? '高考英语题组精讲笔记' : '核心词汇微讲义')).trim().slice(0, 140);

    const rawContent = body.contentJson ?? body.content_json ?? {};
    const parsedContent = typeof rawContent === 'string'
      ? (() => { try { return JSON.parse(rawContent); } catch (_) { return {}; } })()
      : (rawContent && typeof rawContent === 'object' ? rawContent : {});

    // 英语专属“局部 + 整题 + 划词”三合一归并笔记流（按同一题组 sourceQuestionId 自动归并）
    if (subject === 'en') {
      const existingRows = sourceQuestionId
        ? await env.DB.prepare(
            "SELECT * FROM student_study_notes WHERE student_id = ? AND subject = 'en' AND source_question_id = ? AND note_type != 'wrong_question' ORDER BY created_at DESC"
          ).bind(studentId, sourceQuestionId).all()
        : await env.DB.prepare(
            "SELECT * FROM student_study_notes WHERE student_id = ? AND subject = 'en' AND title = ? AND note_type != 'wrong_question' ORDER BY created_at DESC LIMIT 1"
          ).bind(studentId, title).all();

      const allExisting = existingRows?.results || [];
      let baseContent = {};
      if (allExisting.length > 0) {
        for (const r of allExisting) {
          let c = {};
          try { c = JSON.parse(r.content_json || '{}'); } catch (_) {}
          const mergedTmp = mergeEnglishNoteContent(baseContent, { mode: 'add', contentJson: c });
          baseContent = mergedTmp.content;
        }
      }

      const mergeReq = {
        mode: body.mode || (body.saveFullPassage || noteType === 'vocab_passage' ? 'save_all' : (body.unitType && body.unitData ? 'toggle' : 'add')),
        noteType,
        saveFullPassage: Boolean(body.saveFullPassage),
        unitType: body.unitType,
        unitData: body.unitData,
        sourceMeta: body.sourceMeta || parsedContent.sourceMeta,
        contentJson: parsedContent,
        items: body.items
      };
      const mergedRes = mergeEnglishNoteContent(baseContent, mergeReq);

      const hasAnyContent = Boolean(
        mergedRes.content.fullGroupSaved ||
        mergedRes.content.items.length ||
        mergedRes.content.questionItems.length ||
        mergedRes.content.sentenceItems.length ||
        mergedRes.content.writingItems.length ||
        mergedRes.content.excerptItems.length ||
        mergedRes.content.translation
      );

      if (!hasAnyContent && !mergedRes.removed) {
        return reply({ error: 'empty_note', message: '未包含可收录的英语题组笔记、词汇、长难句或摘录内容。' }, 400);
      }

      const primaryRow = allExisting[0] || null;
      if (primaryRow) {
        // 如历史遗留多条同题组卡片，清理多余副卡以保证同一题组仅保留 1 张整洁笔记卡
        if (allExisting.length > 1) {
          for (const extraRow of allExisting.slice(1)) {
            await env.DB.prepare('DELETE FROM student_study_notes WHERE id = ? AND student_id = ?').bind(extraRow.id, studentId).run().catch(() => {});
          }
        }
        if (mergedRes.isEmpty) {
          await env.DB.prepare('DELETE FROM student_study_notes WHERE id = ? AND student_id = ?').bind(primaryRow.id, studentId).run();
          return reply({
            saved: true,
            active: false,
            removed: true,
            deletedCard: true,
            noteId: primaryRow.id,
            content: mergedRes.content,
            message: '已取消收录该条目（该题组暂无其他收录内容，已自动清理空卡片）。'
          });
        }
        if (!mergedRes.changed && !mergedRes.removed && mergeReq.mode !== 'save_all') {
          return reply({
            saved: false,
            duplicate: true,
            active: true,
            noteId: primaryRow.id,
            totalWords: mergedRes.content.items.length,
            content: mergedRes.content,
            message: '该内容已在当前题组笔记卡片中，无需重复收录。'
          });
        }
        const nextTitle = String(body.title || primaryRow.title || title).trim().slice(0, 140);
        await env.DB.prepare(
          "UPDATE student_study_notes SET note_type = 'en_group_note', title = ?, content_json = ?, created_at = datetime('now') WHERE id = ?"
        ).bind(nextTitle, JSON.stringify(mergedRes.content), primaryRow.id).run();

        const unitCount = mergedRes.content.items.length + mergedRes.content.questionItems.length +
          mergedRes.content.sentenceItems.length + mergedRes.content.writingItems.length + mergedRes.content.excerptItems.length;
        return reply({
          saved: true,
          duplicate: false,
          merged: true,
          active: mergedRes.active,
          removed: mergedRes.removed,
          fullGroupSaved: mergedRes.content.fullGroupSaved,
          noteId: primaryRow.id,
          addedCount: mergedRes.addedCount,
          totalWords: mergedRes.content.items.length,
          unitCount,
          content: mergedRes.content,
          message: mergedRes.removed
            ? `已从题组笔记《${nextTitle}》移除该条目（剩余 ${unitCount} 项）`
            : (mergeReq.mode === 'save_all'
              ? `✅ 已将整篇题组全维度精讲归并存入《${nextTitle}》！`
              : `✅ 已归并至题组笔记《${nextTitle}》（累计收录 ${unitCount} 项）`)
        });
      }

      if (mergedRes.removed || mergedRes.isEmpty) {
        return reply({ saved: true, active: false, removed: true, noteId: '', content: mergedRes.content, message: '未找到可取消的收录条目。' });
      }

      const noteId = `note_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      await env.DB.prepare(
        `INSERT INTO student_study_notes (id, student_id, subject, source_question_id, note_type, title, content_json)
         VALUES (?, ?, 'en', ?, 'en_group_note', ?, ?)`
      ).bind(noteId, studentId, sourceQuestionId, title, JSON.stringify(mergedRes.content)).run();

      const unitCount = mergedRes.content.items.length + mergedRes.content.questionItems.length +
        mergedRes.content.sentenceItems.length + mergedRes.content.writingItems.length + mergedRes.content.excerptItems.length;
      return reply({
        saved: true,
        duplicate: false,
        merged: false,
        active: true,
        removed: false,
        fullGroupSaved: mergedRes.content.fullGroupSaved,
        noteId,
        addedCount: mergedRes.addedCount,
        totalWords: mergedRes.content.items.length,
        unitCount,
        content: mergedRes.content,
        message: mergeReq.mode === 'save_all'
          ? `✅ 已将整篇题组全维度解析存入我的学习笔记《${title}》！`
          : `✅ 已创建题组笔记《${title}》并收录当前条目！`
      });
    }

    let incomingItems = [];
    if (Array.isArray(parsedContent.items)) {
      incomingItems = parsedContent.items;
    } else if (Array.isArray(body.items)) {
      incomingItems = body.items;
    } else if (parsedContent.word || parsedContent.phoneticPosMeaning) {
      incomingItems = [parsedContent];
    }

    const normItems = incomingItems.map(it => {
      if (!it || typeof it !== 'object') return null;
      const word = String(it.word || '').trim();
      const phoneticPosMeaning = String(it.phoneticPosMeaning || it.phonetic_pos_meaning || '').trim();
      if (!word && !phoneticPosMeaning) return null;
      return {
        word: word || phoneticPosMeaning.split(/\s+/)[0] || '',
        phoneticPosMeaning: phoneticPosMeaning || word,
        wordFamily: String(it.wordFamily || it.word_family || '').trim(),
        synonyms: String(it.synonyms || '').trim(),
        confusable: String(it.confusable || '').trim()
      };
    }).filter(Boolean);

    const hasHistStudyCard = Boolean(parsedContent.histStudy && typeof parsedContent.histStudy === 'object');
    const hasPoliticsStudyCard = Boolean(parsedContent.politicsStudy && typeof parsedContent.politicsStudy === 'object');
    const hasMathMasterNote = Boolean(
      parsedContent.mathMasterNote &&
      typeof parsedContent.mathMasterNote === 'object' &&
      String(parsedContent.mathMasterNote.noteMarkdown || parsedContent.mathMasterNote.noteTitle || '').trim()
    );
    if (!normItems.length && !parsedContent.translation && !hasHistStudyCard && !hasPoliticsStudyCard && !hasMathMasterNote) {
      return reply({ error: 'empty_note', message: '未包含可收藏的词汇微讲义词条或考点知识卡内容。' }, 400);
    }

    const existingRow = sourceQuestionId
      ? await env.DB.prepare(
          'SELECT * FROM student_study_notes WHERE student_id = ? AND subject = ? AND source_question_id = ? AND note_type = ? LIMIT 1'
        ).bind(studentId, subject, sourceQuestionId, noteType).first()
      : await env.DB.prepare(
          'SELECT * FROM student_study_notes WHERE student_id = ? AND subject = ? AND title = ? AND note_type = ? LIMIT 1'
        ).bind(studentId, subject, title, noteType).first();

    if (existingRow) {
      if ((hasHistStudyCard || hasPoliticsStudyCard || hasMathMasterNote) && !normItems.length) {
        return reply({
          saved: false,
          duplicate: true,
          noteId: existingRow.id,
          totalWords: 0,
          message: hasMathMasterNote
            ? '该数学名师微笔记已在您的学习笔记中，无需重复收藏。'
            : (hasPoliticsStudyCard
              ? '该政治考点五维知识卡已在您的学习笔记中，无需重复收藏。'
              : '该历史考点六维知识卡已在您的学习笔记中，无需重复收藏。')
        });
      }
      let exContent = {};
      try { exContent = JSON.parse(existingRow.content_json || '{}'); } catch (_) {}
      const exItems = Array.isArray(exContent.items) ? exContent.items : [];
      const seenWords = new Set(exItems.map(x => String(x.word || '').toLowerCase()).filter(Boolean));
      const newOnes = normItems.filter(it => {
        const wl = String(it.word || '').toLowerCase();
        if (!wl || seenWords.has(wl)) return false;
        seenWords.add(wl);
        return true;
      });
      const updatedTranslation = parsedContent.translation || exContent.translation || '';
      const translationAdded = Boolean(parsedContent.translation && !exContent.translation);

      if (newOnes.length === 0 && !translationAdded) {
        return reply({
          saved: false,
          duplicate: true,
          noteId: existingRow.id,
          totalWords: exItems.length,
          message: '该词汇微讲义或所选词条已在您的学习笔记中，无需重复收藏。'
        });
      }

      const mergedItems = [...exItems, ...newOnes];
      const mergedContent = {
        ...exContent,
        ...parsedContent,
        translation: updatedTranslation,
        items: mergedItems
      };
      await env.DB.prepare(
        "UPDATE student_study_notes SET content_json = ?, created_at = datetime('now') WHERE id = ?"
      ).bind(JSON.stringify(mergedContent), existingRow.id).run();

      return reply({
        saved: true,
        duplicate: false,
        merged: true,
        noteId: existingRow.id,
        addedCount: newOnes.length,
        totalWords: mergedItems.length,
        message: `✅ 已追加收藏 ${newOnes.length} 个词条至学习笔记《${existingRow.title}》（共 ${mergedItems.length} 词）！`
      });
    }

    const noteId = `note_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const finalContent = {
      ...parsedContent,
      items: normItems
    };
    await env.DB.prepare(
      `INSERT INTO student_study_notes (id, student_id, subject, source_question_id, note_type, title, content_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(noteId, studentId, subject, sourceQuestionId, noteType, title, JSON.stringify(finalContent)).run();

    return reply({
      saved: true,
      duplicate: false,
      merged: false,
      noteId,
      addedCount: normItems.length,
      totalWords: normItems.length,
      message: hasMathMasterNote
        ? `✅ 已将数学名师微笔记《${title}》存入我的学习笔记！`
        : (hasPoliticsStudyCard
          ? `✅ 已将政治考点五维知识卡《${title}》存入我的学习笔记！`
          : (hasHistStudyCard
            ? `✅ 已将历史考点知识卡《${title}》存入我的学习笔记！`
            : `✅ 已将《${title}》（共 ${normItems.length} 个核心词条）存入我的学习笔记！`))
    });
  }

  if ((path === '/api/notes/list' || path === '/api/v1/notes/list') && request.method === 'GET') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const studentId = studentOwner(url.searchParams.get('studentId') || url.searchParams.get('student_id'));
    const subject = String(url.searchParams.get('subject') || 'all').trim();
    const keyword = String(url.searchParams.get('keyword') || '').trim();
    const sortDir = url.searchParams.get('sort') === 'oldest' ? 'ASC' : 'DESC';
    const limit = Math.max(10, Math.min(120, Number(url.searchParams.get('limit') || 60)));

    const where = ['student_id = ?', "note_type <> 'sprint_pending'"];
    const binds = [studentId];
    const reqNoteType = String(url.searchParams.get('noteType') || '').trim();
    if (reqNoteType === 'wrong_question') {
      where.push("note_type = 'wrong_question'");
    } else if (reqNoteType === 'en_group_note') {
      where.push("subject = 'en' AND note_type != 'wrong_question'");
    } else if (reqNoteType === 'math_master_note') {
      where.push("note_type = 'math_master_note'");
    }
    if (subject && subject !== 'all') {
      where.push('subject = ?');
      binds.push(subject);
    }
    if (keyword) {
      where.push('(title LIKE ? OR content_json LIKE ?)');
      binds.push(`%${keyword}%`, `%${keyword}%`);
    }

    const [notesRes, sumRes] = await Promise.all([
      env.DB.prepare(
        `SELECT id, student_id, subject, source_question_id, note_type, title, content_json, created_at
         FROM student_study_notes
         WHERE ${where.join(' AND ')}
         ORDER BY created_at ${sortDir}
         LIMIT ?`
      ).bind(...binds, limit).all(),
      env.DB.prepare(
        "SELECT subject, COUNT(*) AS cnt FROM student_study_notes WHERE student_id = ? AND note_type <> 'sprint_pending' GROUP BY subject"
      ).bind(studentId).all()
    ]);

    const subjectsSummary = { all: 0 };
    for (const s of (sumRes?.results || [])) {
      subjectsSummary[s.subject] = Number(s.cnt || 0);
      subjectsSummary.all += Number(s.cnt || 0);
    }

    const notes = (notesRes?.results || []).map(r => {
      let content = {};
      try { content = JSON.parse(r.content_json || '{}'); } catch (_) {}
      return {
        id: r.id,
        studentId: r.student_id,
        subject: r.subject,
        sourceQuestionId: r.source_question_id || '',
        noteType: r.note_type,
        title: r.title,
        content,
        createdAt: r.created_at
      };
    });

    return reply({ notes, total: notes.length, subjectsSummary });
  }

  if ((path === '/api/notes/delete' || path === '/api/v1/notes/delete') && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const body = await readJsonBody(request);
    const studentId = studentOwner(body.studentId);
    const noteId = String(body.noteId || body.id || '').trim();
    if (!noteId) return reply({ error: 'missing_note_id' }, 400);
    if (noteId.startsWith('sprint_pending_')) return reply({error:'reserved_note_type'},403);
    await env.DB.prepare("DELETE FROM student_study_notes WHERE id = ? AND student_id = ? AND note_type <> 'sprint_pending'").bind(noteId, studentId).run();
    return reply({ deleted: true, noteId });
  }

  // ==================== 三期模块 5：管理员全能总控台 & 智能切题三级去重入库 ====================
  if (path === '/api/v1/admin/overview' && request.method === 'GET') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);

    const stus = await env.DB.prepare(
      `SELECT student_id, display_alias, stage, grade_label, province, city, study_rhythm,
              service_mode, course_enabled, points_balance, cleared_red_count, invite_code, updated_at
       FROM student_profiles ORDER BY updated_at DESC LIMIT 80`
    ).all();

    const wds = await env.DB.prepare(
      `SELECT w.*, s.display_alias FROM withdrawal_requests w
       LEFT JOIN student_profiles s ON w.student_id = s.student_id
       ORDER BY w.created_at DESC LIMIT 50`
    ).all();

    const mnCountRow = await env.DB.prepare(
      'SELECT COUNT(*) AS cnt FROM manual_nodes'
    ).first().catch(() => ({ cnt: 0 }));

    const kbCountRow = await env.DB.prepare(
      'SELECT COUNT(*) AS cnt FROM knowledge_base_docs'
    ).first();

    const kbs = await env.DB.prepare(
      'SELECT doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name, created_at FROM knowledge_base_docs ORDER BY created_at DESC LIMIT 40'
    ).all();

    const qCountRow = await env.DB.prepare(
      "SELECT COUNT(*) AS cnt, SUM(CASE WHEN is_variant = 1 THEN 1 ELSE 0 END) AS variants, SUM(CASE WHEN review_status = 'unreviewed' THEN 1 ELSE 0 END) AS unreviewed, SUM(CASE WHEN length(COALESCE(diagram_svg, '')) > 10 OR length(COALESCE(image_url, '')) > 3 THEN 1 ELSE 0 END) AS svg_cnt FROM question_bank WHERE review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')"
    ).first();

    const qRecent = await env.DB.prepare(
      "SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, diagram_svg, COALESCE(image_url, '') AS image_url, is_variant, review_status, created_at FROM question_bank WHERE review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening') ORDER BY created_at DESC LIMIT 30"
    ).all();

    const subjBreakdownRes = await env.DB.prepare(
      "SELECT stage, subject_key, COUNT(*) AS cnt FROM question_bank WHERE review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening') GROUP BY stage, subject_key ORDER BY cnt DESC"
    ).all().catch(() => ({ results: [] }));

    const kbBreakdownRes = await env.DB.prepare(
      'SELECT stage, subject_key, COUNT(*) AS cnt FROM knowledge_base_docs GROUP BY stage, subject_key ORDER BY cnt DESC'
    ).all().catch(() => ({ results: [] }));

    const D1_LIMIT_BYTES = 5120 * 1024 * 1024;
    const D1_CIRCUIT_BREAKER_BYTES = 4096 * 1024 * 1024;
    const rawMetaBytes = Number(qRecent?.meta?.size_after || stus?.meta?.size_after || kbs?.meta?.size_after || 0);
    let d1UsedBytes = rawMetaBytes;
    const d1SizeSource = rawMetaBytes > 0 ? 'd1_meta' : 'estimated';
    if (!d1UsedBytes) {
      const estRow = await env.DB.prepare(
        `SELECT
          (SELECT COALESCE(SUM(length(stem_text)+length(options_json)+length(answer_text)+length(analysis_text)+256),0) FROM question_bank) +
          (SELECT COALESCE(SUM(length(title)+length(content_markdown)+200),0) FROM knowledge_base_docs) +
          (SELECT COUNT(*)*180 FROM manual_nodes) AS est_bytes`
      ).first().catch(() => ({ est_bytes: 0 }));
      d1UsedBytes = Number(estRow?.est_bytes || 0);
    }
    const d1UsedMB = Number((d1UsedBytes / (1024 * 1024)).toFixed(2));
    const d1UsedPct = Number(((d1UsedBytes / D1_LIMIT_BYTES) * 100).toFixed(2));
    const d1CircuitTripped = d1UsedBytes >= D1_CIRCUIT_BREAKER_BYTES;

    const recentQuestions = (qRecent?.results || []).map(q => {
      const nodeInfo = q.manual_node_id ? findManualNodeById(q.manual_node_id) : null;
      return {
        ...q,
        chapterTitle: nodeInfo?.chapterTitle || '',
        manualNodeTitle: nodeInfo?.title || '',
        teacherReviewStatus: q.review_status || 'unreviewed'
      };
    });

    const aiStatus = await getAdminAiStatus(env.DB, env).catch(() => null);

    return reply({
      students: stus?.results || [],
      withdrawals: wds?.results || [],
      knowledgeDocs: kbs?.results || [],
      knowledgeDocCount: Number(kbCountRow?.cnt || 0),
      manualNodeCount: Number(mnCountRow?.cnt || 0),
      questionBankCount: Number(qCountRow?.cnt || 0),
      variantQuestionCount: Number(qCountRow?.variants || 0),
      unreviewedQuestionCount: Number(qCountRow?.unreviewed || 0),
      svgQuestionCount: Number(qCountRow?.svg_cnt || 0),
      recentQuestions,
      subjectBreakdown: subjBreakdownRes?.results || [],
      kbSubjectBreakdown: kbBreakdownRes?.results || [],
      d1UsedBytes,
      d1LimitBytes: D1_LIMIT_BYTES,
      d1CircuitBreakerBytes: D1_CIRCUIT_BREAKER_BYTES,
      d1UsedMB,
      d1UsedPct,
      d1CircuitTripped,
      d1SizeSource,
      aiStatus
    });
  }

  if (path === '/api/v1/admin/ai/status' && request.method === 'GET') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    return reply(await getAdminAiStatus(env.DB, env));
  }

  if (path === '/api/v1/admin/ai/config' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const body = await readJsonBody(request, MAX_SMALL_JSON);
    const updated = await updateAdminAiConfig(env.DB, env, body || {});
    return reply({ updated: true, aiStatus: updated });
  }

  if (path === '/api/v1/admin/ai/quotas' && request.method === 'GET') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    return reply({ ok: true, tiers: await listAdminTierQuotas(env.DB) });
  }

  if (path === '/api/v1/admin/ai/quotas' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const body = await readJsonBody(request, MAX_SMALL_JSON);
    const tiers = await saveAdminTierQuota(env.DB, accessIdentity?.accountId || accessIdentity?.studentId || 'admin', body || {});
    return reply({ ok: true, updated: true, tiers });
  }

  if (path === '/api/v1/admin/ai/student-quota' && request.method === 'GET') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const studentId = url.searchParams.get('studentId') || '';
    return reply({ ok: true, quota: await getAdminStudentQuota(env.DB, studentId) });
  }

  if (path === '/api/v1/admin/ai/student-quota' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const body = await readJsonBody(request, MAX_SMALL_JSON);
    const quota = await saveAdminStudentQuotaOverride(
      env.DB,
      accessIdentity?.accountId || accessIdentity?.studentId || 'admin',
      body?.studentId || '',
      body || {}
    );
    return reply({ ok: true, updated: true, quota });
  }

  if (path === '/api/v1/admin/ai/reconcile-costs' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    let body = {};
    try { body = await readJsonBody(request, 16 * 1024); } catch (_) {}
    const res = await aiService.reconcileOpenAiCosts({ days: Number(body?.days || 30) });
    const aiStatus = await getAdminAiStatus(env.DB, env);
    return reply({ ...res, aiStatus });
  }

  if (path === '/api/v1/admin/ai/report' && request.method === 'GET') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const format = String(url.searchParams.get('format') || 'json').toLowerCase();
    const limit = Math.min(500, Math.max(10, Number(url.searchParams.get('limit') || 200)));
    const report = await getAdminAiReportData(env.DB, env, { limit });

    if (format === 'csv') {
      const escCsv = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const header = ['时间(Asia/Shanghai)', '请求ID', '尝试ID', '入口', '任务类型', '供应商', '模型', '配额桶', '状态', '错误分类', '切换原因', '输入Tokens', '缓存命中Tokens', '输出Tokens', '推理Tokens', '估算费用USD', 'Neurons', '耗时ms', '预算版本'];
      const lines = [header.map(escCsv).join(',')];
      for (const r of report.logs) {
        lines.push([
          r.createdAtShanghai || r.created_at, r.request_id, r.attempt_id, r.endpoint, r.task_type,
          r.provider, r.model_id, r.bucket, r.status, r.error_category, r.switch_reason,
          r.input_tokens, r.cached_input_tokens, r.output_tokens, r.reasoning_tokens,
          r.estimated_cost_usd, r.neurons_used, r.latency_ms, r.budget_version
        ].map(escCsv).join(','));
      }
      return new Response('\uFEFF' + lines.join('\n'), {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="mrxu-ai-usage-report-${new Date().toISOString().slice(0, 10)}.csv"`,
          'Cache-Control': 'no-store'
        }
      });
    }

    if (format === 'html') {
      const escHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const st = report.status;
      const pmRows = (st.byProviderModel || []).map(r => `<tr><td>${escHtml(r.provider)}</td><td>${escHtml(r.model_id)}</td><td>${r.requests}</td><td>${r.input_tokens}</td><td>${r.output_tokens}</td><td>$${Number(r.estimated_cost_usd || 0).toFixed(4)}</td><td>${r.neurons_used}</td><td>${r.errors}</td></tr>`).join('');
      const logRows = report.logs.slice(0, 80).map(r => `<tr><td>${escHtml(r.createdAtShanghai || r.created_at)}</td><td>${escHtml(r.task_type)}</td><td>${escHtml(r.provider)} / ${escHtml(r.model_id)}</td><td>${escHtml(r.status)}</td><td>${escHtml(r.switch_reason || r.error_category || '--')}</td><td>${r.input_tokens}/${r.output_tokens}</td><td>$${Number(r.estimated_cost_usd || 0).toFixed(5)}</td></tr>`).join('');
      const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>AI 用量与预算台账报表</title><link rel="stylesheet" href="/frontend/styles/site-design.css?v=${siteAssetVersions['/frontend/styles/site-design.css']}" media="screen"><style>body{font-family:var(--site-font,system-ui);font-variant-numeric:tabular-nums;padding:clamp(12px,3vw,24px);color:#0f172a;max-width:1080px;margin:0 auto;overflow-wrap:anywhere}@media screen{body{background:var(--site-canvas)}table{background:#fff}button{padding:8px 12px;border:0;border-radius:6px;color:white;background:var(--site-accent);cursor:pointer}}@media screen and (max-width:760px){table{display:block;overflow:auto;white-space:nowrap}}h1{font-size:20px;margin-bottom:4px;}table{width:100%;border-collapse:collapse;margin:12px 0;font-size:12px;}th,td{border:1px solid #d1d5db;padding:6px 8px;text-align:left;}th{background:#f3f4f6;}.meta{font-size:13px;color:#4b5563;margin-bottom:14px;}@media print{.no-print{display:none;}}</style></head><body><div class="no-print" style="margin-bottom:12px;"><button onclick="window.print()">打印 / 另存为 PDF</button></div><h1>考点消灯 · AI 路由与预算用量报表</h1><div class="meta">生成时间：${escHtml(report.generatedAtShanghai)} | 当前策略：${escHtml(st.routingMode)} | 活动供应商：${escHtml(st.activeProvider)} | 预算版本：${escHtml(st.budgetVersion)} | 数据来源：${st.followsProviderCredit ? '按 OpenAI 额度响应切换（用量为本站估算）' : escHtml(st.balanceSource)+(st.balanceIsEstimate ? '（本站估算/管理员核对）' : '（已对账）')}</div><table><tr><th>OpenAI 本站分配预算</th><th>本站已用 / 挂账</th><th>估算剩余</th><th>赠款到期时间</th><th>Cloudflare 免费 Neurons (UTC)</th><th>CF Paid 已用</th><th>CF Gateway 预付已用</th></tr><tr><td>${st.followsProviderCredit ? '按服务商额度' : '$'+st.openAi.siteAllocatedBudgetUsd.toFixed(2)}</td><td>$${st.openAi.siteSpentUsd.toFixed(4)} / $${st.openAi.siteUnconfirmedUsd.toFixed(4)}</td><td>${st.followsProviderCredit ? '以官方账单为准' : '$'+st.openAi.estimatedEffectiveRemainingUsd.toFixed(4)}</td><td>${st.followsProviderCredit ? '以官方账单为准' : escHtml(st.openAi.grantExpiresAtShanghai || '未设置')}</td><td>${st.cloudflare.freeDailyNeuronsUsed} / ${st.cloudflare.freeDailyNeuronsLimit}</td><td>$${st.cloudflare.paidSpentUsd.toFixed(4)} / $${st.cloudflare.paidMonthlyBudgetUsd.toFixed(2)}</td><td>$${st.cloudflare.gatewayPrepaidSpentUsd.toFixed(4)} / $${st.cloudflare.gatewayPrepaidBudgetUsd.toFixed(2)}</td></tr></table><h2>按供应商与模型统计</h2><table><thead><tr><th>供应商</th><th>模型</th><th>请求数</th><th>输入Tokens</th><th>输出Tokens</th><th>估算费用</th><th>Neurons</th><th>错误数</th></tr></thead><tbody>${pmRows || '<tr><td colspan="8">暂无记录</td></tr>'}</tbody></table><h2>最近调用明细（最多80条）</h2><table><thead><tr><th>时间 (Asia/Shanghai)</th><th>任务</th><th>供应商 / 模型</th><th>状态</th><th>切换/错误原因</th><th>In/Out Tokens</th><th>估算费用</th></tr></thead><tbody>${logRows || '<tr><td colspan="7">暂无记录</td></tr>'}</tbody></table></body></html>`;
      return new Response(html, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
      });
    }

    return reply(report);
  }

  if (path === '/api/v1/admin/export-backup' && request.method === 'GET') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const tableNames = [
      'sys_config_thresholds',
      'manual_nodes',
      'student_profiles',
      'student_manual_progress',
      'school_exam_scores',
      'planning_reports',
      'knowledge_base_docs',
      'question_bank',
      'generated_exams',
      'points_ledger',
      'referral_records',
      'withdrawal_requests'
    ];
    const tables = {};
    const tableCounts = {};
    for (const tbl of tableNames) {
      const res = await env.DB.prepare(`SELECT * FROM ${tbl}`).all().catch(() => ({ results: [] }));
      const rows = res?.results || [];
      tables[tbl] = rows;
      tableCounts[tbl] = rows.length;
    }
    return reply({
      exportedAt: new Date().toISOString(),
      database: 'mingshi-planning-db',
      studio: STUDIO_META,
      tableCounts,
      tables
    });
  }

  if (path === '/api/v1/admin/points-adjust' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    const body = await readJsonBody(request);
    const studentId = String(body.studentId || '').trim();
    const delta = Math.trunc(Number(body.delta) || 0);
    const reason = String(body.reason || '管理员手动充减积分').trim().slice(0, 80);
    if (!studentId || delta === 0) return reply({ error: 'invalid_params' }, 400);

    const res = await adjustStudentPoints(env.DB, studentId, delta, delta > 0 ? 'recharge' : 'admin_adjust', reason);
    return reply({ adjusted: true, studentId, delta, balanceAfter: res.balanceAfter });
  }

  if (path === '/api/v1/admin/toggle-course' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    const body = await readJsonBody(request);
    const studentId = String(body.studentId || '').trim();
    const enabledFlag = body.courseEnabled ? 1 : 0;
    const stu = await ensureStudentRowForWallet(env.DB, studentId);

    const nextMode = enabledFlag ? 'enrolled_course' : (stu.service_mode === 'enrolled_course' ? 'self_study' : stu.service_mode);
    await env.DB.prepare(
      `UPDATE student_profiles SET course_enabled = ?, service_mode = ?, updated_at = datetime('now') WHERE student_id = ?`
    ).bind(enabledFlag, nextMode, stu.student_id).run();

    return reply({ updated: true, studentId: stu.student_id, courseEnabled: enabledFlag === 1, serviceMode: nextMode });
  }

  if (path === '/api/v1/admin/withdraw-audit' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    const body = await readJsonBody(request);
    const withdrawId = String(body.withdrawId || '').trim();
    const decision = body.decision === 'approved' ? 'approved' : 'rejected';
    const note = String(body.adminNote || '').trim().slice(0, 120);

    await ensureD1Tables(env.DB);
    const wd = await env.DB.prepare('SELECT * FROM withdrawal_requests WHERE withdraw_id = ?').bind(withdrawId).first();
    if (!wd) return reply({ error: 'not_found' }, 404);
    if (wd.audit_status !== 'pending') {
      return reply({ error: 'already_reviewed', message: '该笔提现申请已经审核处理过了。' }, 400);
    }

    await env.DB.prepare(
      `UPDATE withdrawal_requests SET audit_status = ?, admin_note = COALESCE(NULLIF(?, ''), admin_note), reviewed_at = datetime('now') WHERE withdraw_id = ?`
    ).bind(decision, note, withdrawId).run();

    if (decision === 'rejected') {
      await adjustStudentPoints(
        env.DB,
        wd.student_id,
        Number(wd.points_amount),
        'admin_adjust',
        `提现申请（${withdrawId}）已驳回并退还积分`
      );
    }

    return reply({ audited: true, withdrawId, decision });
  }

  if (path === '/api/v1/admin/kb-save' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const body = await readJsonBody(request);
    const stage = body.stage === 'junior' ? 'junior' : 'senior';
    const subjectKey = String(body.subjectKey || 'math');
    const kbCategory = body.kbCategory === '总结归纳类' ? '总结归纳类' : '基础必掌握类';
    const title = String(body.title || '').trim();
    const content = String(body.contentMarkdown || '').trim();
    if (!title || !content) return reply({ error: 'missing_fields', message: '请填写知识库标题与正文内容。' }, 400);

    const docId = `kb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    await env.DB.prepare(
      `INSERT INTO knowledge_base_docs (doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      docId,
      stage,
      subjectKey,
      body.manualNodeId || null,
      kbCategory,
      title.slice(0, 120),
      content,
      String(body.sourceFileName || '手工/文档录入').slice(0, 120)
    ).run();

    return reply({ saved: true, docId, kbCategory, title });
  }

  if (path === '/api/v1/admin/ingest-preview' && request.method === 'POST') {
    const body = await readJsonBody(request, 2 * 1024 * 1024);
    const rawText = String(body.rawText || '').trim();
    if (!rawText) return reply({ error: 'empty_text', message: '请先上传试卷文档或粘贴题目文本。' }, 400);

    const stage = body.stage === 'junior' ? 'junior' : 'senior';
    const subjectKey = String(body.subjectKey || 'math');
    const existingQuestions = await loadApprovedD1Questions(env.DB, stage, subjectKey);

    const preview = await splitAndClassifyDocument({
      rawText,
      stage,
      subjectKey,
      aiService: aiService.isAvailable() ? aiService : null,
      role: accessRole,
      endpoint: path,
      requestId,
      existingQuestions
    });
    return reply(preview);
  }

  if (path === '/api/v1/admin/ingest-commit' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    if (url.searchParams.has('manual')) {
      if (request.headers.get('Sec-Fetch-Site') === 'cross-site') return reply({ error: 'origin_not_allowed' }, 403);
      const action = url.searchParams.get('manual');
      try {
        const input = await readJsonBody(request, action === 'upload' ? 4 * 1024 * 1024 + 4096 : 128 * 1024);
        const result = await manualQuestionAction(env, action, input);
        if (action === 'save' || action === 'delete') invalidateWorkerReadCache(env.DB);
        return Response.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
      } catch (error) {
        if (error instanceof SyntaxError) return reply({ error: 'invalid_json', message: '录入格式无效。' }, 400);
        if (error.status) return reply({ error: error.code || 'manual_question_error', message: error.message }, error.status);
        console.error('Manual question action failed', action, error.name);
        return reply({ error: 'manual_question_failed', message: '题库暂时无法完成操作，请保留当前内容后重试。' }, 503);
      }
    }
    await ensureD1Tables(env.DB);
    const body = await readJsonBody(request, 2 * 1024 * 1024);
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length) return reply({ error: 'empty_items' }, 400);

    let approvedCount = 0;
    let variantCount = 0;
    let discardedCount = 0;
    const stmts = [];

    items.forEach((it, idx) => {
      if (it.decision === 'discard') {
        discardedCount += 1;
        return;
      }
      const cleanAns = String(it.answer || '').trim();
      const cleanAna = String(it.analysis || '').trim();
      const isBadAns = !cleanAns || /^(?:略|暂无|见解析|待教师核校)(?:$|[\s（(，,。\.：:])/.test(cleanAns) || cleanAns.includes('待教师核校');
      const isBadAna = !cleanAna || /^(?:略|暂无|暂无解析)(?:$|[\s（(，,。\.：:])/.test(cleanAna) || /按《(?:考点)?过关手册》对应通法/.test(cleanAna);
      if (isBadAns || isBadAna) {
        discardedCount += 1;
        return;
      }
      const isVariant = it.decision === 'variant' ? 1 : 0;
      if (isVariant) variantCount += 1;
      else approvedCount += 1;

      const qId = `qb_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 5)}`;
      const textHash = it.textHash || computeTextHash(it.stem);
      const semanticSig = it.semanticSig || computeSemanticSignature(it.stem);
      stmts.push(
        env.DB.prepare(
          `INSERT INTO question_bank (
            q_id, stage, subject_key, manual_node_id, difficulty, question_type,
            stem_text, options_json, answer_text, analysis_text, image_url,
            text_hash, semantic_sig, is_variant, variant_of_id, source_file_name, review_status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved')`
        ).bind(
          qId,
          it.stage === 'junior' ? 'junior' : 'senior',
          String(it.subjectKey || 'math'),
          it.manualNodeId || null,
          ['基础', '中等', '压轴'].includes(it.difficulty) ? it.difficulty : '中等',
          String(it.questionType || '解答'),
          String(it.stem || ''),
          JSON.stringify(Array.isArray(it.options) ? it.options : []),
          cleanAns,
          cleanAna,
          String(it.imageUrl || it.image_url || '').slice(0, 180),
          textHash,
          semanticSig,
          isVariant,
          it.similarTo?.qId || null,
          String(it.sourceFileName || body.sourceFileName || '管理员工作台切题入库').slice(0, 120)
        )
      );
    });

    for (let i = 0; i < stmts.length; i += 60) {
      await env.DB.batch(stmts.slice(i, i + 60));
    }

    return reply({
      committed: true,
      approvedCount,
      variantCount,
      discardedCount
    });
  }

  if (path === '/api/v1/admin/deep-dedup-clean' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    // Retired clients had a one-click mass update. Keep impact inspection read-only.
    const report = await runDeepBankDeduplication(env.DB, { previewOnly: true });
    return reply({ ...report, previewOnly: true, message: '旧版批量去重仅提供影响预览，未修改题库。' });
  }

  // 逐题 Top-15 检索 + 统一 AI 服务精选接口（供批量入库与全量重打标脚本调用）
  if (path === '/api/v1/admin/match-nodes-ai' && request.method === 'POST') {
    const body = await readJsonBody(request, 1024 * 1024);
    const stage = body.stage === 'junior' ? 'junior' : 'senior';
    const subjectKey = FULL_MANUAL_CATALOG?.[stage]?.[body.subjectKey] ? body.subjectKey : 'math';
    const questions = Array.isArray(body.questions) ? body.questions.slice(0, 25) : [];
    if (!questions.length) return reply({ matches: [] });

    const itemsWithCands = questions.map((q, idx) => {
      const candidates = retrieveTopKManualNodes(stage, subjectKey, q, 15);
      const opts = Array.isArray(q.options) ? q.options.join(' ') : String(q.options || '');
      const cleanAna = cleanQuestionAnalysisForMatching(q.analysis || q.analysis_text || '');
      return {
        qIndex: idx,
        qId: q.qId || q.q_id || String(idx),
        questionType: q.questionType || q.question_type || '综合',
        questionSummary: `${q.stem || q.stem_text || ''} ${opts} ${cleanAna}`.trim(),
        candidates
      };
    });

    const aiSelectionMap = await aiSelectBestNodesForQuestions(
      itemsWithCands,
      aiService.isAvailable() ? aiService : null,
      TEXT_MODEL,
      { requestId, endpoint: path, role: accessRole }
    );
    const matches = itemsWithCands.map(item => {
      const sel = aiSelectionMap.get(item.qIndex);
      const picked = sel?.node || item.candidates[0] || null;
      return {
        qId: item.qId,
        manualNodeId: picked?.nodeId || `${stage}_${subjectKey}_c1_i1`,
        manualNodeTitle: picked?.title || '',
        chapterTitle: picked?.chapterTitle || '',
        method: sel?.method || 'top1_retrieval',
        topCandidates: item.candidates.slice(0, 5)
      };
    });
    return reply({ stage, subjectKey, aiError: aiSelectionMap._lastAiError || null, matches });
  }

  // ==================== 管理员统计徽章下钻明细（题目列表/快捷改标签/删题 & 讲义列表/全文/删讲义） ====================
  if (path === '/api/v1/admin/subject-questions' && request.method === 'GET') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const stageParam = url.searchParams.get('stage');
    const stage = stageParam === 'junior' ? 'junior' : 'senior';
    const rawSubj = String(url.searchParams.get('subjectKey') || 'math').trim();
    const subjectKey = /^[a-z]{2,12}$/.test(rawSubj) ? rawSubj : 'math';
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(url.searchParams.get('pageSize')) || 20));
    const q = String(url.searchParams.get('q') || '').trim();
    const chapterId = String(url.searchParams.get('chapterId') || '').trim().slice(0, 60);

    const whereClauses = ['stage = ?', 'subject_key = ?', "review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')"];
    const binds = [stage, subjectKey];

    if (chapterId) {
      whereClauses.push('(manual_node_id = ? OR substr(COALESCE(manual_node_id, \'\'), 1, ?) = ?)');
      const prefix = `${chapterId}_`;
      binds.push(chapterId, prefix.length, prefix);
    }
    if (q) {
      // Keywords are literal text. D1 caps LIKE pattern bytes, even on valid Chinese filenames.
      const searchable = ['q_id', 'source_file_name', 'stem_text', 'options_json', 'answer_text', 'analysis_text'];
      whereClauses.push('(' + searchable.map(column => `instr(lower(${column}), lower(?)) > 0`).join(' OR ') + ')');
      binds.push(...searchable.map(() => q));
    }

    const whereSql = whereClauses.join(' AND ');
    const cntRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM question_bank WHERE ${whereSql}`).bind(...binds).first();
    const total = Number(cntRow?.cnt || 0);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * pageSize;

    const listRes = await env.DB.prepare(
      `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type,
              stem_text, options_json, answer_text, analysis_text, diagram_svg,
              COALESCE(image_url, '') AS image_url,
              COALESCE(en_study_json, '') AS en_study_json,
              COALESCE(hist_study_json, '') AS hist_study_json,
              COALESCE(politics_study_json, '') AS politics_study_json,
              COALESCE(math_study_json, '') AS math_study_json,
              is_variant, review_status, COALESCE(source_file_name, '') AS source_file_name, created_at
       FROM question_bank WHERE ${whereSql}
       ORDER BY created_at DESC, rowid DESC LIMIT ? OFFSET ?`
    ).bind(...binds, pageSize, offset).all();

    const items = (listRes?.results || []).map(row => {
      const nodeInfo = findManualNodeById(row.manual_node_id);
      let options = [];
      try {
        const parsed = JSON.parse(row.options_json || '[]');
        if (Array.isArray(parsed)) options = parsed;
      } catch (_) {}
      let enStudy = null;
      if (row.en_study_json) {
        try { enStudy = JSON.parse(row.en_study_json); } catch (_) { enStudy = null; }
      }
      let histStudy = null;
      if (row.hist_study_json) {
        try { histStudy = JSON.parse(row.hist_study_json); } catch (_) { histStudy = null; }
      }
      let politicsStudy = null;
      if (row.politics_study_json) {
        try { politicsStudy = JSON.parse(row.politics_study_json); } catch (_) { politicsStudy = null; }
      }
      const mathStudy = parseStudyJson(row.math_study_json);
      return {
        ...row,
        options,
        enStudy,
        histStudy,
        politicsStudy,
        mathStudy,
        chapterId: nodeInfo?.chapterId || '',
        chapterTitle: nodeInfo?.chapterTitle || '',
        manualNodeTitle: nodeInfo?.title || row.manual_node_id || '未分类节点'
      };
    });

    return reply({ stage, subjectKey, total, page: safePage, pageSize, totalPages, items });
  }

  if (path === '/api/v1/admin/question-update-node' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const body = await readJsonBody(request);
    const qId = String(body.qId || '').trim();
    const manualNodeId = String(body.manualNodeId || '').trim();
    const difficulty = ['基础', '中等', '压轴'].includes(body.difficulty) ? body.difficulty : null;
    if (!qId || !manualNodeId) {
      return reply({ error: 'missing_fields', message: '缺少题目 ID 或目标《过关手册》节点 ID。' }, 400);
    }
    const nodeInfo = findManualNodeById(manualNodeId);
    if (!nodeInfo || nodeInfo.nodeId !== manualNodeId) {
      return reply({ error: 'invalid_manual_node', message: '指定的《过关手册》细分题型节点不存在。' }, 400);
    }

    await env.DB.prepare(
      "UPDATE question_bank SET manual_node_id = ?, difficulty = COALESCE(?, difficulty), review_status = 'approved' WHERE q_id = ?"
    ).bind(manualNodeId, difficulty, qId).run();

    return reply({
      updated: true,
      qId,
      manualNodeId,
      chapterId: nodeInfo.chapterId || '',
      chapterTitle: nodeInfo.chapterTitle || '',
      manualNodeTitle: nodeInfo.title || ''
    });
  }

  if (request.method === 'POST' && ['/api/v1/admin/question-delete', '/api/v1/admin/kb-delete'].includes(path)) {
    return reply({ error: 'legacy_delete_retired', message: '旧版题目与讲义删除入口已停用。手动录入的试题请在录入回执中核对后删除。' }, 410);
  }

  if (path === '/api/v1/admin/subject-kb-docs' && request.method === 'GET') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const stageParam = url.searchParams.get('stage');
    const stage = stageParam === 'junior' ? 'junior' : 'senior';
    const rawSubj = String(url.searchParams.get('subjectKey') || 'math').trim();
    const subjectKey = /^[a-z]{2,12}$/.test(rawSubj) ? rawSubj : 'math';
    const q = String(url.searchParams.get('q') || '').trim().slice(0, 80);

    const whereClauses = ['stage = ?', 'subject_key = ?'];
    const binds = [stage, subjectKey];
    if (q) {
      const kw = `%${q}%`;
      whereClauses.push("(title LIKE ? OR COALESCE(source_file_name, '') LIKE ? OR content_markdown LIKE ? OR kb_category LIKE ?)");
      binds.push(kw, kw, kw, kw);
    }

    const res = await env.DB.prepare(
      `SELECT doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown,
              COALESCE(source_file_name, '') AS source_file_name, length(content_markdown) AS char_count, created_at
       FROM knowledge_base_docs WHERE ${whereClauses.join(' AND ')}
       ORDER BY created_at DESC, rowid DESC LIMIT 200`
    ).bind(...binds).all();

    const items = (res?.results || []).map(row => {
      const nodeInfo = row.manual_node_id ? findManualNodeById(row.manual_node_id) : null;
      return {
        ...row,
        chapterTitle: nodeInfo?.chapterTitle || '',
        manualNodeTitle: nodeInfo?.title || ''
      };
    });

    return reply({ stage, subjectKey, total: items.length, items });
  }

  // 图片型公式网格表视觉 OCR -> 标准 LaTeX（经统一 AI 服务保留图片调用）
  if (path === '/api/v1/admin/ocr-formula-sheet' && request.method === 'POST') {
    if (!aiService.isAvailable()) return reply({ error: 'ai_unavailable' }, 503);
    const body = await readJsonBody(request, MAX_BODY);
    const imageDataUrl = String(body.imageDataUrl || '').trim();
    if (!imageDataUrl.startsWith('data:image/')) {
      return reply({ error: 'invalid_image' }, 400);
    }
    try {
      const res = await aiService.generate({
        requestId,
        endpoint: path,
        taskType: 'formula_ocr',
        role: accessRole,
        systemPrompt: '你是专业数学/物理/化学 LaTeX 公式 OCR 识别器。输入图片包含按编号排列的独立数学公式或符号。请严格识别每个编号对应的表达式并转为标准 KaTeX 兼容的 LaTeX 字符串（不要包含外部 $ 符号）。只输出合法 JSON 对象：{"1":"...","2":"..."}。',
        userText: '请逐条准确识别图片中每一行编号旁边的数学公式或符号，输出JSON字典（键为编号字符串，值为纯LaTeX表达式）。',
        images: [imageDataUrl],
        maxOutputTokens: 1500,
        temperature: 0.05,
        jsonMode: true,
        timeoutMs: 45000,
        validateFn: (rawText) => {
          const m = String(rawText || '').match(/\{[\s\S]*\}/);
          if (!m) return { ok: false, reasons: ['未识别出JSON字典'] };
          try {
            const parsed = JSON.parse(m[0]);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
              return { ok: true, value: parsed };
            }
          } catch (_) {}
          return { ok: false, reasons: ['公式JSON格式不合法'] };
        },
        payloadSummary: { hasImage: true }
      });
      return reply({ formulas: res.value || {}, rawText: res.text });
    } catch (err) {
      return replyAiServiceError(err, 'ocr_failed', '公式图片识别失败，请稍后重试。');
    }
  }

  // 批量纯文本/完整公式题 AI 严密求解补全（复杂推理直接路由 Sol）
  if (path === '/api/v1/admin/solve-questions-ai' && request.method === 'POST') {
    if (!aiService.isAvailable()) return reply({ error: 'ai_unavailable' }, 503);
    const body = await readJsonBody(request, MAX_BODY);
    const items = Array.isArray(body.items) ? body.items.slice(0, 8) : [];
    if (!items.length) return reply({ results: [] });

    const formattedItems = items.map(it => ({
      qId: String(it.qId || ''),
      stage: it.stage === 'junior' ? '初中/中考' : '高中/高考',
      subject: String(it.subjectKey || ''),
      type: String(it.questionType || ''),
      stem: String(it.stem || '').slice(0, 900),
      options: Array.isArray(it.options) ? it.options.slice(0, 4) : [],
      existingAnswer: String(it.existingAnswer || '').slice(0, 260)
    }));

    const sysPrompt =
      '你是严谨的中国初高中全科教研命题与解题专家。你将收到一组题目JSON数组。对每道题请严格执行以下两步判断：\n' +
      '1. 先检查题目是否100%信息自洽且可确定唯一标准答案：凡涉及“如图/下图/图中/阴影部分”但无图、听力题目无听力原文、阅读/诗歌/文言文题缺少原文材料、题干残缺或开放性主观作文无唯一标准答案，或你无法100%确定正确答案，必须标记 solvable:false 并给出 reason。\n' +
      '2. 若题目纯文字/公式完整且可严格求解：输出精确的 answer（若输入已含正确的 existingAnswer 可核验保留并规范格式）与清晰分步的中文精讲 analysis（80~260字，所有数学物理化学公式统一用标准行内 $...$ LaTeX 包裹，严禁出现“略”“见解析”“待教师核校”等占位词）。\n' +
      '必须仅返回合法 JSON 数组：[{"qId":"...","solvable":true,"answer":"...","analysis":"..."}] 或 {"qId":"...","solvable":false,"reason":"..."}。';

    try {
      const res = await aiService.generate({
        requestId,
        endpoint: path,
        taskType: 'question_solve_complex',
        role: accessRole,
        systemPrompt: sysPrompt,
        userText: JSON.stringify(formattedItems),
        maxOutputTokens: 3200,
        temperature: 0.1,
        timeoutMs: 50000,
        validateFn: (rawText) => {
          const m = String(rawText || '').match(/\[[\s\S]*\]/);
          if (!m) return { ok: false, reasons: ['未返回JSON数组'] };
          try {
            const parsed = JSON.parse(m[0]);
            if (Array.isArray(parsed)) return { ok: true, value: parsed };
          } catch (_) {}
          return { ok: false, reasons: ['JSON数组解析失败'] };
        },
        payloadSummary: { itemCount: formattedItems.length }
      });
      return reply({ results: res.value || [], rawText: res.text });
    } catch (err) {
      if (err instanceof AiServiceError) {
        return replyAiServiceError(err);
      }
      return reply({ error: err.message || 'solve_failed', results: [] }, 502);
    }
  }

  // 英语完整语篇套题（阅读理解/完形填空/语法填空/七选五）AI 补全全部小题答案与逐空独立精析
  if (path === '/api/v1/admin/merge-solve-passage' && request.method === 'POST') {
    if (!aiService.isAvailable()) return reply({ error: 'ai_unavailable' }, 503);
    const body = await readJsonBody(request, MAX_BODY);
    const stage = body.stage === 'junior' ? '初中/中考' : '高中/高考';
    const genre = String(body.genre || '阅读/语法填空').slice(0, 32);
    const fullStem = String(body.fullStem || '').slice(0, 6500);
    const existingAnswers = Array.isArray(body.existingAnswers) ? body.existingAnswers.slice(0, 30) : [];
    const expectedNos = Array.isArray(body.expectedNos) ? body.expectedNos.slice(0, 30) : [];
    if (!fullStem) return reply({ error: 'missing_stem' }, 400);

    const sysPrompt =
      '你是资深中国初高中英语教研命题与解析专家。你将收到一篇完整的英语语篇大题（阅读理解 / 完形填空 / 语法填空 / 七选五），以及已有的部分题号参考答案。\n' +
      '请严格按以下要求输出完整三模块结构化内容：\n' +
      '1. 必须覆盖题中每一个空或每一道小题，每一空/每小题独立给出【考查语法点/阅读定位句 + 变形推导或干扰项排除依据 + 核心语境翻译】，严禁出现“同上”、“句意同上”、“见第N题”、“略”等敷衍词。\n' +
      '2. 提供完整的【全文/题干与选项地道翻译】(`translation`)。\n' +
      '3. 提取本篇 `5~10` 个中高考核心高频词/短语组成 `vocab_handout` 数组，每个词条必须包含 4 个维度：`word`、`phoneticPosMeaning`(单词+音标+词性释义)、`wordFamily`(词性变形家族)、`synonyms`(同义近义词替换)、`confusable`(形近易混词一句点明区别)。\n' +
      '4. 仅输出严格合法 JSON：{"items":[{"no":"题号","answer":"标准答案","analysis":"独立完整解析"}],"translation":"完整中文译文","vocab_handout":[{"word":"...","phoneticPosMeaning":"...","wordFamily":"...","synonyms":"...","confusable":"..."}]}。';

    const userMsg = JSON.stringify({
      stage,
      genre,
      expectedNos,
      existingAnswers,
      passageAndQuestions: fullStem
    });

    try {
      const res = await aiService.generate({
        requestId,
        endpoint: path,
        taskType: 'english_passage_solve',
        role: accessRole,
        systemPrompt: sysPrompt,
        userText: userMsg,
        maxOutputTokens: 4000,
        temperature: 0.1,
        jsonMode: true,
        timeoutMs: 60000,
        validateFn: (rawText) => {
          const parsed = parseLenientJsonObject(rawText);
          if (parsed && Array.isArray(parsed.items)) return { ok: true, value: parsed };
          return { ok: false, reasons: ['未返回包含 items 数组的完整语篇 JSON'] };
        },
        payloadSummary: { stage, genre }
      });
      const parsed = res.value || {};
      return reply({
        items: Array.isArray(parsed?.items) ? parsed.items : [],
        translation: String(parsed?.translation || ''),
        vocab_handout: Array.isArray(parsed?.vocab_handout) ? parsed.vocab_handout : [],
        rawText: res.text
      });
    } catch (err) {
      if (err instanceof AiServiceError) {
        return replyAiServiceError(err);
      }
      return reply({ error: err.message || 'merge_solve_failed', items: [] }, 502);
    }
  }

  // ==================== 英语单题即时 AI 精讲/译文/核心词汇微讲义生成并写库（支持学生端与教师端） ====================
  if ((path === '/api/v1/english/enrich-question' || path === '/api/english/enrich-question') && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const body = await readJsonBody(request, MAX_SMALL_JSON);
    const qId = String(body.qId || '').trim();
    const force = Boolean(body.force);
    if (!qId) return reply({ error: 'missing_qid', message: '缺少题目编号 qId。' }, 400);

    const row = await env.DB.prepare(
      `SELECT q_id, stage, subject_key, question_type, stem_text, options_json,
              answer_text, analysis_text, COALESCE(en_study_json, '') AS en_study_json
       FROM question_bank WHERE q_id = ? LIMIT 1`
    ).bind(qId).first();
    if (!row) {
      return reply({ error: 'question_not_found', message: '云端题库中未找到该道题目（内置示范题无需重复生成）。' }, 404);
    }
    if (String(row.subject_key || '').toLowerCase() !== 'en') {
      return reply({ error: 'not_english_question', message: '该接口仅支持英语科目题目。' }, 400);
    }

    const existingStudy = normalizeEnglishStudyPayload({ en_study_json: row.en_study_json });
    if (!force && existingStudy && existingStudy.translation && existingStudy.vocabHandout.length >= 5) {
      return reply({
        cached: true,
        generated: false,
        qId,
        enStudy: existingStudy,
        analysis: String(row.analysis_text || existingStudy.deepAnalysis || '')
      });
    }

    if (!aiService.isAvailable()) return reply({ error: 'ai_unavailable', message: 'AI 服务暂未启用。' }, 503);

    let opts = [];
    try { opts = JSON.parse(row.options_json || '[]'); } catch (_) { opts = []; }
    const stageLabel = row.stage === 'junior' ? '初中/中考英语' : '高中/高考英语';
    const stemStr = String(row.stem_text || '');
    const qTypeStr = String(row.question_type || '英语综合');
    const isComplexEn = stemStr.length > 900 || /完形|阅读|七选五|语法填空|写作/.test(qTypeStr + stemStr);
    const sysPrompt =
      '你是资深中国初高中英语教研命题与精讲专家。你将收到一道完整的英语真题（题型、题干、选项、现有答案与简要解析）。\n' +
      '请严格输出以下三个结构化模块，用于学生复习与名师讲义展示：\n' +
      '1. `deep_analysis`（120~420字）：完整【逐题精讲】，必须写明考查语法点/阅读定位句（如某段某句），说明正确选项/填词为何对以及各干扰项为何错（若为多空语篇须逐空说明），严禁出现“略”“同上”“见上题”等敷衍词。\n' +
      '2. `translation`：完整【全文/题干与选项地道翻译】（单选/填空需翻译题干和所有选项；语篇类需提供流畅完整的中文译文）。\n' +
      '3. `vocab_handout`：提炼本篇 `5~10` 个中高考核心高频词汇或固定短语，每个词条必须严格包含 4 个维度：\n' +
      '   - `word`: 英文单词或核心短语\n' +
      '   - `phoneticPosMeaning`: 国际音标 + 词性 + 核心考纲释义\n' +
      '   - `wordFamily`: 词性变形家族及高频固定搭配\n' +
      '   - `synonyms`: 同义/近义替换词\n' +
      '   - `confusable`: 形近/音近易混词一句话辨析\n' +
      '必须仅返回严格合法 JSON：{"deep_analysis":"...","translation":"...","vocab_handout":[{"word":"...","phoneticPosMeaning":"...","wordFamily":"...","synonyms":"...","confusable":"..."}]}。';

    const userMsg = JSON.stringify({
      stage: stageLabel,
      questionType: qTypeStr,
      stem: stemStr.slice(0, 6200),
      options: Array.isArray(opts) ? opts.slice(0, 12) : [],
      answer: String(row.answer_text || '').slice(0, 600),
      existingAnalysis: String(row.analysis_text || '').slice(0, 1000)
    });

    try {
      const gen = await aiService.generate({
        requestId,
        endpoint: path,
        taskType: isComplexEn ? 'english_enrich_complex' : 'english_enrich_simple',
        role: accessRole,
        systemPrompt: sysPrompt,
        userText: userMsg,
        maxOutputTokens: 4000,
        temperature: 0.1,
        jsonMode: true,
        timeoutMs: 60000,
        validateFn: (rawText) => {
          const parsed = parseLenientJsonObject(rawText);
          const deepAnalysisText = String(parsed?.deep_analysis || parsed?.deepAnalysis || parsed?.analysis || row.analysis_text || '').trim();
          const normalizedStudy = normalizeEnglishStudyPayload({
            translation: parsed?.translation || '',
            deepAnalysis: deepAnalysisText,
            vocabHandout: Array.isArray(parsed?.vocab_handout) ? parsed.vocab_handout : (Array.isArray(parsed?.vocabHandout) ? parsed.vocabHandout : [])
          });
          if (!normalizedStudy || !normalizedStudy.translation || normalizedStudy.vocabHandout.length < 3) {
            return { ok: false, reasons: ['译文或词汇微讲义词条不足 3 个'] };
          }
          return { ok: true, value: { normalizedStudy, deepAnalysisText } };
        },
        retryHintBuilder: (reasons) => `\n\n【修正要求】上次输出未通过质量校验：${reasons.join('；')}。请补全 translation、deep_analysis 及至少 5 个完整 4 维 vocab_handout 词条，仅输出合法 JSON。`,
        payloadSummary: { qId, stage: row.stage }
      });

      const { normalizedStudy, deepAnalysisText } = gen.value;
      const oldAna = String(row.analysis_text || '').trim();
      const shouldReplaceAna = oldAna.length < 40 || /^(?:略|同上|暂无)/.test(oldAna);
      const finalAnalysis = shouldReplaceAna && deepAnalysisText.length >= 25 ? deepAnalysisText : (oldAna || deepAnalysisText);

      const idemKey = headerIdemKey || (body.requestId ? `en_enrich:${qId}:${String(body.requestId).slice(0, 64)}` : '');
      const writeRes = await runIdempotentOperation(env.DB, {
        idempotencyKey: idemKey,
        requestId,
        endpoint: path,
        fn: async () => {
          await env.DB.prepare(
            `UPDATE question_bank
             SET en_study_json = ?, analysis_text = ?
             WHERE q_id = ?`
          ).bind(JSON.stringify(normalizedStudy), finalAnalysis, qId).run();
          return {
            cached: false,
            generated: true,
            qId,
            enStudy: normalizedStudy,
            analysis: finalAnalysis
          };
        }
      });

      return reply(writeRes.result || {
        cached: false,
        generated: true,
        qId,
        enStudy: normalizedStudy,
        analysis: finalAnalysis
      });
    } catch (err) {
      if (err instanceof AiServiceError) {
        if (err.code === 'ai_incomplete_output') {
          return reply({
            error: 'ai_incomplete_output',
            message: 'AI 本次返回译文或词汇微讲义不完整，请重试一次。'
          }, 502);
        }
        return replyAiServiceError(err);
      }
      const msg = String(err?.message || '');
      const isQuota = /4006|quota|neurons|limit/i.test(msg);
      return reply({
        error: isQuota ? 'ai_quota_exceeded' : 'enrich_failed',
        message: isQuota
          ? 'AI 额度暂已用尽，请稍后再试。'
          : `生成英语译文与词汇微讲义失败：${msg}`
      }, isQuota ? 429 : 502);
    }
  }

function parseLenientJsonObject(rawRes) {
  if (rawRes && typeof rawRes === 'object' && !Array.isArray(rawRes)) {
    if (rawRes.reasoningType || rawRes.thinkingSteps || rawRes.coreOverview) return rawRes;
    if (rawRes.response && typeof rawRes.response === 'object' && !Array.isArray(rawRes.response)) {
      return rawRes.response;
    }
  }
  const rawText = typeof rawRes?.response === 'string'
    ? rawRes.response
    : (rawRes?.choices?.[0]?.message?.content || (typeof rawRes === 'string' ? rawRes : JSON.stringify(rawRes?.response ?? {})));
  const s = String(rawText || '').trim();
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : (s.match(/\{[\s\S]*\}/)?.[0] || '');
  if (!candidate) return null;
  try { return JSON.parse(candidate); } catch (_) {}
  // 容错修复：去除尾逗号并转义字符串内未转义换行
  const repaired = candidate
    .replace(/,\s*([}\]])/g, '$1')
    .replace(/"((?:\\.|[^"\\])*)"/g, (_, inner) => `"${inner.replace(/\r?\n/g, '\\n')}"`);
  try { return JSON.parse(repaired); } catch (_) { return null; }
}

function buildHistorySummaryAnalysis(normStudy) {
  return [
    `【思路判定：${normStudy.reasoningType}】${normStudy.thinkingSteps.step1Clues}`,
    `【时空与背景】${normStudy.coreOverview.background}`,
    `【人物/举措/影响】${normStudy.coreOverview.figures}；${normStudy.coreOverview.measures}；${normStudy.coreOverview.impact}`,
    `【关联时间线】${normStudy.timeline.map(t => `${t.year} ${t.event}`).join(' → ')}`,
    `【人教版教材溯源】${normStudy.textbookTrace.book}${normStudy.textbookTrace.lesson}（${normStudy.textbookTrace.approxPage}）`,
    `【思维排除】${normStudy.thinkingSteps.step3Options}`
  ].join('\n');
}

async function generateVerifiedHistoryStudy(aiServiceOrBinding, row, meta = {}) {
  let opts = [];
  if (Array.isArray(row.options)) {
    opts = row.options;
  } else {
    try { opts = JSON.parse(row.options_json || '[]'); } catch (_) { opts = []; }
  }
  const cleanAnsLetter = String(row.answer_text ?? row.answer ?? '').trim().replace(/[^A-D]/gi, '').toUpperCase();
  const qType = String(row.question_type || row.questionType || '选择');
  const isMcq4 = qType.includes('选择') && Array.isArray(opts) && opts.length === 4 && cleanAnsLetter.length === 1;
  const wrongLetters = isMcq4 ? ['A', 'B', 'C', 'D'].filter(l => l !== cleanAnsLetter) : [];
  const step3TaskHint = isMcq4
    ? `【强制逐项排雷】本题唯一正确答案为 ${cleanAnsLetter} 项！你在 thinkingSteps.step3Options 中必须按“${cleanAnsLetter}项（正确原因）+ ${wrongLetters.map(l => `${l}项（具体错误原因：时间超前/滞后、史实张冠李戴、以偏概全或过度推断）`).join(' + ')}”逐一写透，绝对不能漏掉 ${wrongLetters.join('、')} 中任何一个字母！`
    : '【强制材料大题模板】本题为非选择材料大题！你在 thinkingSteps.step3Options 中必须按“【材料拆解】... 【教材迁移】... 【标准踩分点】...”三段逐条展开，每段至少60字！';

  const sysPrompt =
    '你是拥有20年新高考历史命题与教研经验的资深专家。你将收到一道高中历史真题（严禁篡改原题干史料、选项或标准答案）。\n' +
    '请严格对照人教版统编高中历史5册教材（《中外历史纲要（上/下）》《选择性必修1/2/3》），输出**严格合法 JSON**（不要输出注释或 markdown 以外的多余文字；reasoningType 只能取“时间推理”、“事件推理”或“时空+事件双维推理”之一），总有效字数务必达到 **850~1150 汉字**（严禁低于 650 字，严禁使用“略”“同上”“结合所学可知”无下文等偷懒词汇）：\n' +
    '{\n' +
    '  "reasoningType": "时空+事件双维推理",\n' +
    '  "thinkingSteps": {\n' +
    '    "step1Clues": "第一步·抓题眼（60~100字）：逐一圈出题干中的时间词、空间地域、官职/文献/阶层名词及转折限定词，说明为何锁定该核心史实。",\n' +
    '    "step2Era": "第二步·联时代（60~100字）：点明该历史时期政治制度、经济结构、社会风尚或国际格局的阶段性特征。",\n' +
    '    "step3Options": "第三步·逐项排雷/材料拆解（220~350字）：必须写满正确项依据及全部错误项（A/B/C/D中每一个错项分别点名分析），材料大题须含【材料拆解】【教材迁移】【标准踩分点】三标头。"\n' +
    '  },\n' +
    '  "timeline": [\n' +
    '    {"year": "公元前/具体年份", "event": "前置背景事件", "significance": "对本题史实演进的铺垫意义（15~30字）"},\n' +
    '    {"year": "关键年份", "event": "核心标尺事件", "significance": "直接印证题干的制度或时代标志（15~30字）"},\n' +
    '    {"year": "承接年份", "event": "后续深化事件", "significance": "制度延续或转折结果（15~30字）"},\n' +
    '    {"year": "对照年份", "event": "横向/纵向对比事件", "significance": "用于排除易混干扰项的时间锚点（15~30字）"}\n' +
    '  ],\n' +
    '  "coreOverview": {\n' +
    '    "background": "历史背景与根本原因（70~120字，结合经济基础与政治诉求展开）",\n' +
    '    "figures": "核心人物/阶级派别/主导机构（30~60字）",\n' +
    '    "measures": "主要举措/核心内容（70~120字，条理清晰）",\n' +
    '    "impact": "历史影响与深层评价（70~120字，兼顾当世实效与长远流弊）"\n' +
    '  },\n' +
    '  "textbookTrace": {\n' +
    '    "book": "《选择性必修1·国家制度与社会治理》或《中外历史纲要（上/下）》等标准书名",\n' +
    '    "unit": "第X单元 单元完整标题",\n' +
    '    "lesson": "第X课 课名",\n' +
    '    "subheading": "对应教材子目名称",\n' +
    '    "approxPage": "约第XX页（以统编版教材为准）",\n' +
    '    "quote": "教材中可直接支撑本题定论的核心主干表述原句（不少于20字）"\n' +
    '  },\n' +
    '  "stickyNotes": [\n' +
    '    {"title": "高频命题陷阱与易混概念辨析", "content": "提炼本题背后新高考常考陷阱或长效答题模板（60~100字）"}\n' +
    '  ]\n' +
    '}';

  const userMsg = JSON.stringify({
    sourceFile: row.source_file_name || row.sourceFileName || '',
    questionType: qType,
    stem: String(row.stem_text ?? row.stem ?? '').slice(0, 5000),
    options: Array.isArray(opts) ? opts.slice(0, 8) : [],
    answer: String(row.answer_text ?? row.answer ?? '').slice(0, 800),
    existingAnalysis: String(row.analysis_text ?? row.existingAnalysis ?? '').slice(0, 1200),
    mandatoryInstruction: step3TaskHint
  });

  const validateHist = (aiRes) => {
    const parsed = parseLenientJsonObject(aiRes);
    const candidateStudy = normalizeHistoryStudyPayload(parsed || {});
    const gate = inspectSeniorHistoryEnrichmentQuality({
      ...row,
      stage: 'senior',
      subject_key: 'hist',
      question_type: qType,
      options: opts,
      answer_text: row.answer_text ?? row.answer ?? '',
      histStudy: candidateStudy
    }, { checkRoteStem: false });
    return { ok: gate.pass, value: candidateStudy, reasons: gate.reasons };
  };

  const buildHistRetryHint = (reasons) =>
    `\n\n【重要修正要求】你上一次输出的 JSON 未通过系统防偷懒门禁，具体扣分点为：${reasons.join('；')}。\n本次请务必逐条修正上述缺失，保证 step1Clues >= 50字、step2Era >= 50字、step3Options 点名剖析 ${isMcq4 ? wrongLetters.join('与') + ' 全部错项' : '【材料拆解】【教材迁移】【标准踩分点】'}，且全部字段去空白总字数超过 750 字！请仅输出严格合法单层 JSON。`;

  if (typeof aiServiceOrBinding?.generate === 'function') {
    try {
      const gen = await aiServiceOrBinding.generate({
        requestId: meta.requestId,
        endpoint: meta.endpoint || '/api/v1/history/enrich-question',
        taskType: 'history_study_complex',
        role: meta.role || 'student',
        systemPrompt: sysPrompt,
        userText: userMsg,
        maxOutputTokens: 4096,
        temperature: 0.15,
        jsonMode: true,
        timeoutMs: 65000,
        maxAttempts: 4,
        validateFn: validateHist,
        retryHintBuilder: buildHistRetryHint,
        payloadSummary: { qId: row.q_id || '', qType }
      });
      return { normStudy: gen.value, lastReasons: [] };
    } catch (err) {
      if (err instanceof AiServiceError && err.code === 'ai_incomplete_output') {
        return { normStudy: null, lastReasons: err.reasons || ['未通过六维质量门禁'] };
      }
      throw err;
    }
  }

  let normStudy = null;
  let lastReasons = [];
  for (let attempt = 0; attempt < 3; attempt++) {
    let timer;
    try {
      const retryHint = attempt > 0 && lastReasons.length ? buildHistRetryHint(lastReasons) : '';
      const aiRes = await Promise.race([
        aiServiceOrBinding.run(TEXT_MODEL, {
          messages: [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: userMsg + retryHint }
          ],
          max_tokens: 4096,
          temperature: attempt === 0 ? 0.15 : 0.25
        }),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('hist_enrich_timeout')), 60000); })
      ]);
      const check = validateHist(aiRes);
      if (check.ok) {
        normStudy = check.value;
        break;
      }
      lastReasons = check.reasons;
    } finally {
      clearTimeout(timer);
    }
  }
  return { normStudy, lastReasons };
}

  // ==================== 高中历史新题预生成六维深解并过熔断门禁（不写库，仅管理员调用） ====================
  if (path === '/api/v1/history/generate-study' && request.method === 'POST') {
    if ((await resolveAccessRole(request, env, url)) !== 'admin') {
      return reply({ error: 'unauthorized', message: '该批量生成接口仅限管理员调用。' }, 401);
    }
    if (!aiService.isAvailable()) return reply({ error: 'ai_unavailable', message: 'AI 服务暂未启用。' }, 503);
    const body = await readJsonBody(request, MAX_SMALL_JSON);
    if (!String(body.stem || body.stem_text || '').trim()) {
      return reply({ error: 'missing_stem', message: '缺少题干。' }, 400);
    }
    try {
      const { normStudy, lastReasons } = await generateVerifiedHistoryStudy(aiService, body, {
        requestId,
        endpoint: path,
        role: accessRole
      });
      if (!normStudy) {
        return reply({
          error: 'ai_incomplete_output',
          message: `AI 返回六维历史解析未达到防偷懒熔断标准（${lastReasons.slice(0, 3).join('；')}）`
        }, 502);
      }
      return reply({
        generated: true,
        totalChars: computeHistoryStudyCharCount(normStudy),
        histStudy: normStudy,
        summaryAnalysis: buildHistorySummaryAnalysis(normStudy)
      });
    } catch (err) {
      return replyAiServiceError(err, 'hist_generate_failed', `生成高中历史六维解析失败：${err?.message || ''}`);
    }
  }

  // ==================== 高中历史单题即时 AI《六维一体深度解析》生成并写库（支持学生端与教师端） ====================
  if ((path === '/api/v1/history/enrich-question' || path === '/api/history/enrich-question') && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const body = await readJsonBody(request, MAX_SMALL_JSON);
    const qId = String(body.qId || '').trim();
    const force = Boolean(body.force);
    if (!qId) return reply({ error: 'missing_qid', message: '缺少题目编号 qId。' }, 400);

    const row = await env.DB.prepare(
      `SELECT q_id, stage, subject_key, manual_node_id, question_type, stem_text, options_json,
              answer_text, analysis_text, source_file_name, COALESCE(hist_study_json, '') AS hist_study_json
       FROM question_bank WHERE q_id = ? LIMIT 1`
    ).bind(qId).first();
    if (!row) {
      return reply({ error: 'question_not_found', message: '云端题库中未找到该道历史题目。' }, 404);
    }
    if (String(row.subject_key || '').toLowerCase() !== 'hist') {
      return reply({ error: 'not_history_question', message: '该接口仅支持历史科目题目。' }, 400);
    }

    const existingCheck = inspectSeniorHistoryEnrichmentQuality({ ...row, stage: 'senior', subject_key: 'hist' }, { checkRoteStem: false });
    if (!force && existingCheck.pass && existingCheck.study?.hasRichData) {
      return reply({
        cached: true,
        generated: false,
        qId,
        histStudy: existingCheck.study,
        analysis: String(row.analysis_text || '')
      });
    }

    if (!aiService.isAvailable()) return reply({ error: 'ai_unavailable', message: 'AI 服务暂未启用。' }, 503);

    try {
      const { normStudy, lastReasons } = await generateVerifiedHistoryStudy(aiService, row, {
        requestId,
        endpoint: path,
        role: accessRole
      });
      if (!normStudy) {
        return reply({
          error: 'ai_incomplete_output',
          message: `AI 返回六维历史解析未达到防偷懒熔断标准（${lastReasons.slice(0, 3).join('；')}），请重试一次。`
        }, 502);
      }

      const summaryAnalysis = buildHistorySummaryAnalysis(normStudy);
      const oldAna = String(row.analysis_text || '').trim();
      const finalAnalysis = oldAna.length >= 60 ? oldAna : summaryAnalysis;

      const idemKey = headerIdemKey || (body.requestId ? `hist_enrich:${qId}:${String(body.requestId).slice(0, 64)}` : '');
      const writeRes = await runIdempotentOperation(env.DB, {
        idempotencyKey: idemKey,
        requestId,
        endpoint: path,
        fn: async () => {
          await env.DB.prepare(
            `UPDATE question_bank SET hist_study_json = ?, analysis_text = ? WHERE q_id = ?`
          ).bind(JSON.stringify(normStudy), finalAnalysis, qId).run();
          return {
            cached: false,
            generated: true,
            qId,
            histStudy: normStudy,
            analysis: finalAnalysis
          };
        }
      });

      return reply(writeRes.result || {
        cached: false,
        generated: true,
        qId,
        histStudy: normStudy,
        analysis: finalAnalysis
      });
    } catch (err) {
      return replyAiServiceError(err, 'hist_enrich_failed', `生成高中历史六维解析失败：${err?.message || ''}`);
    }
  }

async function runSingleAiCallWithRetry({
  aiBinding,
  taskType = 'english_3d9m_section',
  endpoint = '/api/v1/english/generate-3d9m',
  role = 'admin',
  requestId = '',
  sysPrompt,
  userPayload,
  maxTokens = 4096,
  validateFn,
  timeoutMs = 55000,
  jsonMode = false
}) {
  if (typeof aiBinding?.generate === 'function') {
    try {
      const gen = await aiBinding.generate({
        requestId: requestId || undefined,
        endpoint,
        taskType,
        role,
        systemPrompt: sysPrompt,
        userText: userPayload,
        maxOutputTokens: maxTokens,
        temperature: 0.12,
        jsonMode,
        timeoutMs,
        maxAttempts: 4,
        validateFn: (rawText) => validateFn(rawText),
        retryHintBuilder: (reasons) => `\n\n【重要修正要求】上次输出未通过质量校验：${reasons.join('；')}。\n本次请务必逐条补全，严格使用要求的小标题与排版格式，严禁复述提示词或偷懒缩写！`,
        payloadSummary: { taskType }
      });
      return { ok: true, value: gen.value };
    } catch (err) {
      if (err instanceof AiServiceError && err.code === 'ai_incomplete_output') {
        return { ok: false, reasons: err.reasons || ['输出不完整'] };
      }
      throw err;
    }
  }

  let lastReasons = [];
  for (let attempt = 0; attempt < 3; attempt++) {
    let timer;
    try {
      const retryMsg = attempt > 0 && lastReasons.length
        ? `\n\n【重要修正要求】上次输出未通过质量校验：${lastReasons.join('；')}。\n本次请务必逐条补全，严格使用要求的小标题与排版格式，严禁复述提示词或偷懒缩写！`
        : '';
      const aiRes = await Promise.race([
        aiBinding.run(TEXT_MODEL, {
          messages: [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: userPayload + retryMsg }
          ],
          max_tokens: maxTokens,
          temperature: attempt === 0 ? 0.12 : 0.22
        }),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('en_ai_subcall_timeout')), timeoutMs); })
      ]);
      const check = validateFn(aiRes);
      if (check.ok) return { ok: true, value: check.value };
      lastReasons = check.reasons || ['输出不完整'];
    } finally {
      clearTimeout(timer);
    }
  }
  return { ok: false, reasons: lastReasons };
}

function stripAiFences(aiRes) {
  const raw = typeof aiRes === 'string'
    ? aiRes
    : (typeof aiRes?.response === 'string'
      ? aiRes.response
      : (aiRes?.choices?.[0]?.message?.content || ''));
  return String(raw || '').trim().replace(/^```(?:markdown|text|md)?\s*/i, '').replace(/```$/i, '').trim();
}

function extractExpectedItemNumbers(stemText, groupTitle) {
  const nums = new Set();
  for (const m of stemText.matchAll(/(?:^|\n)\s*(\d{1,2})\.\s+/g)) {
    nums.add(Number(m[1]));
  }
  for (const m of stemText.matchAll(/_{2,}(\d{1,2})_{2,}/g)) {
    nums.add(Number(m[1]));
  }
  const rangeMatch = String(groupTitle || '').match(/\b(\d{1,2})\s*[-–~]\s*(\d{1,2})\b/);
  if (rangeMatch && nums.size === 0) {
    for (let n = Number(rangeMatch[1]); n <= Number(rangeMatch[2]); n++) nums.add(n);
  }
  return [...nums].filter(n => n > 0).sort((a, b) => a - b);
}

async function generateVerifiedSeniorEnglish3D9M(aiBinding, row, meta = {}) {
  let opts = [];
  if (Array.isArray(row.options)) {
    opts = row.options;
  } else {
    try { opts = JSON.parse(row.options_json || '[]'); } catch (_) { opts = []; }
  }
  const stemText = String(row.stem_text ?? row.stem ?? '').slice(0, 12000);
  const answerText = String(row.answer_text ?? row.answer ?? '').slice(0, 6000);
  const qType = String(row.question_type || row.questionType || '选择');
  const existingAnalysis = String(row.analysis_text ?? row.existingAnalysis ?? '')
    .replace(/句意同上[。，,]?|解析同上[。，,]?|同上[。，,]?/g, '（请独立写出该句完整译文与语境依据）')
    .slice(0, 5000);
  const groupTitle = String(row.groupTitle || row.topicHint || row.manualNodeId || '').slice(0, 120);

  const isWriting = /写作|读后续写/.test(qType) || (!/阅读理解/.test(groupTitle) && /书面表达|读后续写|写一封邮件|假定你是/.test(stemText + groupTitle));
  const isGrammarFill = (/填空/.test(qType) && !/完形/.test(qType)) || /填入\s*1\s*个适当的单词/.test(stemText + groupTitle);
  const isCloze = /完形/.test(qType + groupTitle) || (/___41___|___1___/.test(stemText) && /\b41\.\s+A\./.test(stemText));
  const isSevenOfFive = /七选五/.test(qType) || /七选五|多余选项/.test(stemText + groupTitle);
  const expectedNums = isWriting ? [] : extractExpectedItemNumbers(stemText, groupTitle);

  const userPayloadStr = JSON.stringify({
    sourceFile: row.source_file_name || row.sourceFileName || '',
    groupTitle,
    questionType: qType,
    stem: stemText,
    options: Array.isArray(opts) ? opts.slice(0, 60) : [],
    answer: answerText,
    officialReferenceAnalysis: existingAnalysis
  });

  // 子调用 1：【逐题答案与选项全析】
  const part1DetailInstruction = isWriting
    ? '本题为高考写作题：请完整写出【审题立意与要点全览】、【高考第五档满分级英文范文全文】、范文逐句踩分点评（说明用了哪些高级词汇与从句），以及普通学生最易犯的审题/语法/中式英语雷区警示。'
    : (isGrammarFill
      ? `本题为语法填空（共 ${expectedNums.length || 10} 空，题号 ${expectedNums.join(', ')}）：必须按题号逐一分析每一空！每空必须包含：①**正确答案**；②**为什么填这个词**（逐层拆解主谓宾与空前空后提示词关系，判断词性转换/谓语时态语态主谓一致/非谓语/三大从句）；③**易错干扰排除**（普通学生最容易误填的错误形式及原因）。严禁跳号或合并简写！`
      : (isCloze
        ? `本题为完形填空（共 ${expectedNums.length || 15} 空，题号 ${expectedNums.join(', ')}）：必须按题号从第 ${expectedNums[0] || 41} 空到第 ${expectedNums[expectedNums.length - 1] || 55} 空**逐空全析，一空都不能漏**！每空包含：①**正确答案**；②**为什么选这个答案**（点明上下文词汇复现、情感脉络或固定搭配依据）；③**为什么不选其他选项**（逐项拆解另外 3 个错项的词义错位或语境冲突）。`
        : (isSevenOfFive
          ? `本题为阅读理解七选五（题号 ${expectedNums.join(', ')}）：必须逐空写出第 ${expectedNums.join('、')} 空的**正确选项、空前空后原句衔接依据（指代词/逻辑连词/同源词复现）**，并在末尾单独列出其余 2 个多余干扰选项分别与上下文冲突的具体原因！`
          : `本题为阅读理解选择题（题号 ${expectedNums.join(', ')}）：必须按题号逐题列出：①**正确答案**；②**为什么选这个答案**（精准引用原文第几段哪句原话+中文逻辑推理，基础薄弱同学也能看懂）；③**为什么不选其他选项**（必须逐一指出 A/B/C/D 其余 3 个错误选项分别属于无中生有、偷换概念、张冠李戴、过度推断、正反混淆中的哪类陷阱及原文反证）。`)));

  const sysPart1 =
    '你是拥有20年新高考英语一线教学经验的私教名师，专门辅导基础偏薄弱的普通高中生。请只撰写第一部分内容，直接以标题 `【逐题答案与选项全析】` 开头。\n' +
    `${part1DetailInstruction}\n` +
    '硬性要求：\n1. 语言清晰耐心地讲透推理链，严禁写“略”“同上”“答案核对依据”或“内部质检”；\n2. 严禁把“硬性要求/按小题题号逐题列出……”等指令文字抄入正文；\n3. 直接输出纯中文/英文排版文本，不要用 JSON 包裹。';

  // 子调用 2：【全篇逐句对照翻译】 + 【逐句语法结构详细剖析】
  const sysPart2Sent =
    '你是耐心的重点高中英语语法与精读私教名师，面向基础偏薄弱的学生逐句带读整篇文章。请只输出以下**两个【...】标题及其逐句内容**，直接从 `【全篇逐句对照翻译】` 第一行开始输出（不要 JSON 包裹）：\n\n' +
    '【全篇逐句对照翻译】\n' +
    '将全文每一句（如果是完形/七选五/语法填空，先把正确答案填入空格还原完整句；如果是写作题，先逐句翻译题干要点再给出参考高分范文的逐句英汉对照）按自然句顺序编号为 `①`、`②`、`③`……直到篇末最后一句。每条固定两行：\n' +
    '① [完整英文原句]\n中文：[地道通顺的中文翻译]\n\n' +
    '【逐句语法结构详细剖析】\n' +
    '使用与上方**完全一致的句子编号**（`①`、`②`、`③`……），对每一句话（除极短的 3 词以内感叹句外，**一句都不能跳**）做详细句子结构解剖：\n' +
    '- 明确指出**句子主干**（主语 + 谓语 + 宾语/表语）；\n' +
    '- 明确指出**修饰成分与特殊结构**（定语从句、状语从句、名词性从句、非谓语动词短语作定语/状语、介词短语、插入语、倒装/强调句等），用大白话告诉学生哪个词修饰哪个词。\n' +
    '严禁复述本指令句子或使用“略/同上/除特别简单的短句外”。';

  // 子调用 3：【超初中词汇列表精讲】 + 【本篇重点语法点专题精讲】 + 【高考实战解题策略】
  const sysPart2Rest =
    '你是新高考英语教研名师。请为提供的高中英语题目撰写以下**三个【...】模块**（直接从 `【超初中词汇列表精讲】` 开始输出，不要 JSON 包裹）：\n\n' +
    '【超初中词汇列表精讲】\n' +
    '筛出文章与题干选项中所有超出初中课本范围的高中词汇及核心高频短语（**必须提供 10~18 个词条**），**严格且只使用 standard Markdown 表格**输出，严禁写成长段落！表格表头必须严格为：\n' +
    '| 单词 | 音标 | 词性 | 本篇中文释义 | 延伸扩展 |\n' +
    '| --- | --- | --- | --- | --- |\n' +
    '每一行 5 列必须全部填满，`延伸扩展`列写清楚该词的同根词不同词性变化、近义词/反义词辨析以及高考高频固定搭配。\n\n' +
    '【本篇重点语法点专题精讲】\n' +
    '提炼本篇最核心的 3~4 个高考高频语法专题（如非谓语动词作定/状语、关系代词 vs 关系副词、虚拟语气/时态语态呼应等），每点必须引用文中具体原句，再用普通学生一眼能懂的语言写出语法规则与**判断口诀**。\n\n' +
    '【高考实战解题策略】\n' +
    '针对本篇具体题型，总结考场上可直接套用的 3~4 步实战做题流程与高危避坑提醒。\n' +
    '严禁复述任何写作说明文字，严禁出现“内部质检/略/同上”。';

  // 子调用 4：Tab 3 核心词汇微讲义结构化 JSON（供前端一键加入学习笔记）
  const sysVocabJson =
    '你是资深高考英语名师。请根据提供的题目提取 7~10 个高考高频词汇或熟词生义短语，严格输出单层 JSON（不要有多余解释）：\n' +
    '{"vocab_handout":[{"word":"单词","phoneticPosMeaning":"音标 + 词性 + 本篇核心汉义","wordFamily":"同根词变形家族","synonyms":"高考同义替换词 2~3 个","confusable":"形近/义近易混词对比"}]}\n' +
    '每个词条全部 5 个字段必须非空填满！';

  const baseReqId = meta.requestId || `en3d9m_${Date.now().toString(36)}`;
  const endpoint = meta.endpoint || '/api/v1/english/generate-3d9m';
  const role = meta.role || 'admin';

  const [res1, res2, res3, res4] = await Promise.all([
    runSingleAiCallWithRetry({
      aiBinding,
      taskType: 'english_3d9m_section',
      endpoint,
      role,
      requestId: `${baseReqId}_p1`,
      sysPrompt: sysPart1,
      userPayload: userPayloadStr,
      maxTokens: 4096,
      validateFn: (aiRes) => {
        let t = stripAiFences(aiRes);
        if (!t.includes('【逐题答案与选项全析】')) t = `【逐题答案与选项全析】\n${t}`;
        const missing = expectedNums.filter(n => !new RegExp(`(?:^|[^\\d])${n}(?:[^\\d]|$)`).test(t));
        const bodyLen = t.replace(/\s+/g, '').length;
        const reasons = [];
        if (bodyLen < (expectedNums.length >= 8 ? 1100 : 480)) reasons.push(`Part1 字数过短 (${bodyLen})`);
        if (missing.length > 0) reasons.push(`漏析题号: ${missing.join(',')}`);
        if (/(?:答案核对依据|内部质检|按小题题号逐题列出)/.test(t)) reasons.push('包含禁用提示词或内部备注');
        if (/(?:句意同上|解析同上|解释同上|用法同上|思路同上|考点同上|(?:详见|见|如|同|参见|与)第\s*\d+\s*题)/.test(t) || /(?:^|[，,。；;\s])(?:同上|同前)(?:$|[，,。；;\s])/.test(t)) {
          reasons.push('禁止写“句意同上/同上/见第N题”，必须写出完整句子翻译与解析');
        }
        return { ok: reasons.length === 0, value: t, reasons };
      }
    }),
    runSingleAiCallWithRetry({
      aiBinding,
      taskType: 'english_3d9m_section',
      endpoint,
      role,
      requestId: `${baseReqId}_p2`,
      sysPrompt: sysPart2Sent,
      userPayload: userPayloadStr,
      maxTokens: 4096,
      validateFn: (aiRes) => {
        const t = stripAiFences(aiRes);
        const reasons = [];
        if (!t.includes('【全篇逐句对照翻译】')) reasons.push('缺【全篇逐句对照翻译】');
        if (!t.includes('【逐句语法结构详细剖析】')) reasons.push('缺【逐句语法结构详细剖析】');
        const idx2 = t.indexOf('【逐句语法结构详细剖析】');
        const transPart = idx2 > 0 ? t.slice(0, idx2) : t;
        const gramPart = idx2 > 0 ? t.slice(idx2) : '';
        if (!transPart.includes('①') || !transPart.includes('②')) reasons.push('逐句翻译缺少 ①、② 编号');
        if (!gramPart.includes('①') || !gramPart.includes('②')) reasons.push('逐句语法剖析缺少 ①、② 编号');
        if (t.replace(/\s+/g, '').length < 850) reasons.push('Part2 逐句精读总字数不足');
        if (/(?:除特别简单的短句外|严禁复述本指令)/.test(t)) reasons.push('包含提示词复述');
        if (/(?:句意同上|解析同上|(?:^|[，,。；;\s])(?:同上|同前)(?:$|[，,。；;\s]))/.test(t)) reasons.push('禁止写“句意同上/同上”');
        return { ok: reasons.length === 0, value: t, reasons };
      }
    }),
    runSingleAiCallWithRetry({
      aiBinding,
      taskType: 'english_3d9m_section',
      endpoint,
      role,
      requestId: `${baseReqId}_p3`,
      sysPrompt: sysPart2Rest,
      userPayload: userPayloadStr,
      maxTokens: 4096,
      validateFn: (aiRes) => {
        const t = stripAiFences(aiRes);
        const reasons = [];
        for (const h of ['【超初中词汇列表精讲】', '【本篇重点语法点专题精讲】', '【高考实战解题策略】']) {
          if (!t.includes(h)) reasons.push(`缺少 ${h}`);
        }
        const tblLines = t.split(/\r?\n/).map(l => l.trim()).filter(l => l.startsWith('|') && (l.match(/\|/g) || []).length >= 5);
        const hasSep = tblLines.some(l => /^\|(?:\s*:?-{2,}:?\s*\|){4,}/.test(l));
        const dataRows = tblLines.filter(l => !/^\|(?:\s*:?-{2,}:?\s*\|){4,}/.test(l));
        if (!hasSep || dataRows.length < 7) reasons.push(`词汇表需为5列Markdown表格且含至少6行词条(当前${Math.max(0, dataRows.length - 1)}行)`);
        if (/(?:必须提供\s*10~18\s*个词条|严禁复述任何写作说明)/.test(t)) reasons.push('包含提示词复述');
        return { ok: reasons.length === 0, value: t, reasons };
      }
    }),
    runSingleAiCallWithRetry({
      aiBinding,
      taskType: 'english_vocab_json',
      endpoint,
      role,
      requestId: `${baseReqId}_p4`,
      sysPrompt: sysVocabJson,
      userPayload: userPayloadStr,
      maxTokens: 2500,
      jsonMode: true,
      validateFn: (aiRes) => {
        const parsed = parseLenientJsonObject(aiRes);
        const arr = Array.isArray(parsed?.vocab_handout) ? parsed.vocab_handout : (Array.isArray(parsed?.vocabHandout) ? parsed.vocabHandout : []);
        const norm = normalizeEnglishStudyPayload({ translation: 'placeholder-translation-ok', vocabHandout: arr });
        const check = inspectEnglishEnrichmentQuality({ stage: 'senior', subject_key: 'en', ...norm });
        return { ok: check.pass, value: norm.vocabHandout, reasons: check.reasons };
      }
    })
  ]);

  if (!res1.ok) return { ok: false, reasons: res1.reasons };
  if (!res2.ok) return { ok: false, reasons: res2.reasons };
  if (!res3.ok) return { ok: false, reasons: res3.reasons };

  // Tab 2 译文直接复用【全篇逐句对照翻译】正文，保证与精读版块 100% 一致
  const s2Start = res2.value.indexOf('【全篇逐句对照翻译】');
  const s3Start = res2.value.indexOf('【逐句语法结构详细剖析】');
  const sentenceTransBody = res2.value.slice(s2Start + '【全篇逐句对照翻译】'.length, s3Start > s2Start ? s3Start : undefined).trim();

  let vocabHandout = res4.ok ? res4.value : [];
  if (!vocabHandout || vocabHandout.length < 5) {
    // 若 JSON 抽卡偶发失败，则从【超初中词汇列表精讲】5列 Markdown 表格无损提取词汇卡
    const tblRows = res3.value
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => l.startsWith('|') && (l.match(/\|/g) || []).length >= 5 && !/^\|(?:\s*:?-{2,}:?\s*\|){4,}/.test(l));
    vocabHandout = tblRows.slice(1, 11).map(rowLine => {
      const cells = rowLine.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
      if (!cells[0] || /单词/.test(cells[0])) return null;
      return {
        word: cells[0],
        phoneticPosMeaning: [cells[1], cells[2], cells[3]].filter(Boolean).join(' '),
        wordFamily: cells[4] || '高频词性派生与搭配',
        synonyms: cells[4] || '语境同义表达',
        confusable: '注意结合本篇语境词性区分'
      };
    }).filter(Boolean);
  }

  const deepAnalysis = [
    '【第一部分：逐题答案与正误全析】',
    res1.value.trim(),
    '',
    '【第二部分：语篇深度精读拓展】',
    res2.value.trim(),
    '',
    res3.value.trim()
  ].join('\n');

  const normStudy = normalizeEnglishStudyPayload({
    translation: sentenceTransBody,
    deepAnalysis,
    vocabHandout
  });

  const gateModules = inspectSeniorEnglishTwoPartSixModules({
    stage: 'senior',
    subject_key: 'en',
    stem_text: stemText,
    deep_analysis: normStudy.deepAnalysis
  }, { minChars: 2200 });

  const gateEnrich = inspectEnglishEnrichmentQuality({
    stage: 'senior',
    subject_key: 'en',
    stem_text: stemText,
    enStudy: normStudy
  });

  const allReasons = [...(gateModules.reasons || []), ...(gateEnrich.reasons || [])];
  return {
    ok: gateModules.pass && gateEnrich.pass,
    reasons: allReasons,
    totalChars: gateModules.totalChars,
    enStudy: normStudy
  };
}

  // ==================== 高中英语样板/批量：生成“三大维度·九大子模块”深解 + 译文 + 4维词汇讲义（仅管理员） ====================
  if (path === '/api/v1/english/generate-3d9m' && request.method === 'POST') {
    if ((await resolveAccessRole(request, env, url)) !== 'admin') {
      return reply({ error: 'unauthorized', message: '该批量生成接口仅限管理员调用。' }, 401);
    }
    if (!aiService.isAvailable()) return reply({ error: 'ai_unavailable', message: 'AI 服务暂未启用。' }, 503);
    const body = await readJsonBody(request, MAX_SMALL_JSON);
    if (!String(body.stem || body.stem_text || '').trim()) {
      return reply({ error: 'missing_stem', message: '缺少题干。' }, 400);
    }
    try {
      const gen = await generateVerifiedSeniorEnglish3D9M(aiService, body, {
        requestId,
        endpoint: path,
        role: accessRole
      });
      if (!gen.ok || !gen.enStudy) {
        return reply({
          error: 'ai_incomplete_output',
          message: `AI 返回高中英语三大维度·九大子模块未达门禁标准（${(gen.reasons || []).slice(0, 3).join('；')}）`
        }, 502);
      }
      return reply({
        generated: true,
        totalChars: gen.totalChars,
        enStudy: gen.enStudy,
        deepAnalysis: gen.enStudy.deepAnalysis
      });
    } catch (err) {
      return replyAiServiceError(err, 'en_3d9m_generate_failed', `生成高中英语三大维度精解失败：${err?.message || ''}`);
    }
  }

function buildPoliticsSummaryAnalysis(normStudy) {
  const pb = normStudy.problemBreaking || {};
  const tt = normStudy.textbookTrace || {};
  const dd = normStudy.deepDerivation || {};
  const lines = [
    `【设问与材料破题】${pb.module} · ${pb.questionCategory} · 核心行为主体：${pb.coreSubject}；${pb.materialClues}`,
    `【统编版教材精准溯源】${tt.book} · ${tt.unit} · ${tt.lesson} · ${tt.frame}（${tt.approxPage}）：${tt.corePrinciples}`
  ];
  if (Array.isArray(dd.optionAnalysis) && dd.optionAnalysis.length) {
    lines.push('【逐肢/逐项推导】' + dd.optionAnalysis.map(o => `${o.label}${o.trapType ? `[${o.trapType}]` : ''}：${o.analysis}`).join('；'));
  }
  if (Array.isArray(dd.scoringPoints) && dd.scoringPoints.length) {
    lines.push('【采分点分点作答】' + dd.scoringPoints.map(s => `${s.pointTitle}：${s.principle}；结合材料：${s.materialAnalysis}`).join('\n'));
  }
  if (dd.templateAndHotspot) {
    lines.push(`【答题思路模板与时政热点升华】${dd.templateAndHotspot}`);
  }
  if (Array.isArray(normStudy.confusableAndRelated) && normStudy.confusableAndRelated.length) {
    lines.push('【易混易错与关联考点】' + normStudy.confusableAndRelated.map(c => `${c.title}：${c.distinction}`).join('；'));
  }
  if (Array.isArray(normStudy.recitationSummary) && normStudy.recitationSummary.length) {
    lines.push('【相关需背诵知识总结】' + normStudy.recitationSummary.map(r => `${r.title}：${r.content}`).join('；'));
  }
  return lines.join('\n');
}

async function generateVerifiedPoliticsStudy(aiServiceOrBinding, row, meta = {}) {
  let opts = [];
  if (Array.isArray(row.options)) {
    opts = row.options;
  } else {
    try { opts = JSON.parse(row.options_json || '[]'); } catch (_) { opts = []; }
  }
  const qType = String(row.question_type || row.questionType || '选择');
  const ansText = String(row.answer_text ?? row.answer ?? '').trim();
  const isChoice = qType.includes('选择') || /^[A-D]$/i.test(ansText);

  const sysPrompt =
    '你是拥有20年新高考思想政治命题与阅卷经验的资深教研专家。请严格对照统编版高中思想政治全部7册教材（必修1《中国特色社会主义》、必修2《经济与社会》、必修3《政治与法治》、必修4《哲学与文化》、选择性必修1《当代国际政治与经济》、选择性必修2《法律与生活》、选择性必修3《逻辑与思维》），为提供的高中政治真题输出**严格合法的单层 JSON**（总有效字数务必 ≥ 650 汉字，严禁写“略”“同上”等占位词）：\n' +
    '{\n' +
    '  "problemBreaking": {\n' +
    '    "module": "考查的统编版教材模块，如 必修2《经济与社会》",\n' +
    '    "questionCategory": "设问类型（是什么/为什么/怎么办/体现类/认识类/评析类/推导类）",\n' +
    '    "coreSubject": "核心行为主体（如党、政府、人大、政协、公民、企业、市场、司法机关、主权国家）",\n' +
    '    "materialClues": "提炼题干材料的关键信息句及逻辑转向分析（50~110字）"\n' +
    '  },\n' +
    '  "textbookTrace": {\n' +
    '    "book": "统编版高中思想政治·必修X《...》或选择性必修X《...》",\n' +
    '    "unit": "第X单元 完整标题",\n' +
    '    "lesson": "第X课 完整标题",\n' +
    '    "frame": "第X框 框题名称",\n' +
    '    "approxPage": "统编版教材第XX-XX页",\n' +
    '    "corePrinciples": "核心主干原理与规范政治术语（60~140字）"\n' +
    '  },\n' +
    '  "deepDerivation": {\n' +
    `    "isSubjective": ${isChoice ? 'false' : 'true'},\n` +
    (isChoice
      ? '    "optionAnalysis": [{"label":"题肢①或选项A","status":"correct|wrong","trapType":"若wrong填陷阱类型如行为主体张冠李戴/知识性错误/夸大作用/偷换概念/与材料主旨无关；若correct填正确入选","analysis":"具体推导原因"}],\n    "scoringPoints": [],\n'
      : '    "optionAnalysis": [],\n    "scoringPoints": [{"pointTitle":"采分点一·...","principle":"教材核心原理与规范政治术语","materialAnalysis":"结合材料关键信息的精准推导分析"}],\n') +
    '    "templateAndHotspot": "答题思路模板与时政热点升华点拨（60~130字）"\n' +
    '  },\n' +
    '  "confusableAndRelated": [\n' +
    '    {"title": "易混概念A vs 易混概念B", "distinction": "精准对比辨析与防错提醒（50~100字）"}\n' +
    '  ],\n' +
    '  "recitationSummary": [\n' +
    '    {"title": "必背原理1 · ...", "content": "紧扣统编教材原文的规范术语、主干原理、高频金句及答题理论依据（可用 **加粗核心词**，40~100字）"},\n' +
    '    {"title": "必背原理2 · ...", "content": "补充第二条核心背诵要点与主观题通用规范表述（40~100字）"}\n' +
    '  ]\n' +
    '}';

  const userMsg = JSON.stringify({
    sourceFile: row.source_file_name || row.sourceFileName || '',
    questionType: qType,
    stem: String(row.stem_text ?? row.stem ?? '').slice(0, 5000),
    options: Array.isArray(opts) ? opts.slice(0, 8) : [],
    answer: ansText.slice(0, 1500),
    existingAnalysis: String(row.analysis_text ?? row.existingAnalysis ?? '').slice(0, 2000)
  });

  const validatePolitics = (aiRes) => {
    const parsed = parseLenientJsonObject(aiRes);
    const candidateStudy = normalizePoliticsStudyPayload(parsed || {});
    const gate = inspectSeniorPoliticsEnrichmentQuality({
      ...row,
      stage: 'senior',
      subject_key: 'politics',
      question_type: qType,
      options: opts,
      answer_text: ansText,
      politicsStudy: candidateStudy
    });
    return { ok: gate.pass, value: candidateStudy, reasons: gate.reasons };
  };

  const buildPolRetryHint = (reasons) => `\n\n【修正要求】上次未通过门禁：${reasons.join('；')}。请补全并仅输出合法 JSON。`;

  if (typeof aiServiceOrBinding?.generate === 'function') {
    try {
      const gen = await aiServiceOrBinding.generate({
        requestId: meta.requestId,
        endpoint: meta.endpoint || '/api/v1/politics/enrich-question',
        taskType: 'politics_study_complex',
        role: meta.role || 'student',
        systemPrompt: sysPrompt,
        userText: userMsg,
        maxOutputTokens: 4096,
        temperature: 0.15,
        jsonMode: true,
        timeoutMs: 65000,
        maxAttempts: 4,
        validateFn: validatePolitics,
        retryHintBuilder: buildPolRetryHint,
        payloadSummary: { qId: row.q_id || '', qType }
      });
      return { normStudy: gen.value, lastReasons: [] };
    } catch (err) {
      if (err instanceof AiServiceError && err.code === 'ai_incomplete_output') {
        return { normStudy: null, lastReasons: err.reasons || ['未通过政治四维质量门禁'] };
      }
      throw err;
    }
  }

  let normStudy = null;
  let lastReasons = [];
  for (let attempt = 0; attempt < 3; attempt++) {
    let timer;
    try {
      const retryHint = attempt > 0 && lastReasons.length ? buildPolRetryHint(lastReasons) : '';
      const aiRes = await Promise.race([
        aiServiceOrBinding.run(TEXT_MODEL, {
          messages: [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: userMsg + retryHint }
          ],
          max_tokens: 4096,
          temperature: attempt === 0 ? 0.15 : 0.25
        }),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('politics_enrich_timeout')), 60000); })
      ]);
      const check = validatePolitics(aiRes);
      if (check.ok) {
        normStudy = check.value;
        break;
      }
      lastReasons = check.reasons;
    } finally {
      clearTimeout(timer);
    }
  }
  return { normStudy, lastReasons };
}

  // ==================== 高中政治四维旗舰解析按需 AI 生成与写库（对齐历史模块） ====================
  if (path === '/api/v1/politics/generate-study' && request.method === 'POST') {
    if ((await resolveAccessRole(request, env, url)) !== 'admin') {
      return reply({ error: 'unauthorized', message: '该批量生成接口仅限管理员调用。' }, 401);
    }
    if (!aiService.isAvailable()) return reply({ error: 'ai_unavailable', message: 'AI 服务暂未启用。' }, 503);
    const body = await readJsonBody(request, MAX_SMALL_JSON);
    if (!String(body.stem || body.stem_text || '').trim()) {
      return reply({ error: 'missing_stem', message: '缺少题干。' }, 400);
    }
    try {
      const { normStudy, lastReasons } = await generateVerifiedPoliticsStudy(aiService, body, {
        requestId,
        endpoint: path,
        role: accessRole
      });
      if (!normStudy) {
        return reply({
          error: 'ai_incomplete_output',
          message: `AI 返回政治四维解析未达门禁标准（${lastReasons.slice(0, 3).join('；')}）`
        }, 502);
      }
      return reply({
        generated: true,
        totalChars: computePoliticsStudyCharCount(normStudy),
        politicsStudy: normStudy,
        summaryAnalysis: buildPoliticsSummaryAnalysis(normStudy)
      });
    } catch (err) {
      return replyAiServiceError(err, 'politics_generate_failed', `生成高中政治四维解析失败：${err?.message || ''}`);
    }
  }

  if ((path === '/api/v1/politics/enrich-question' || path === '/api/politics/enrich-question') && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const body = await readJsonBody(request, MAX_SMALL_JSON);
    const qId = String(body.qId || '').trim();
    const force = Boolean(body.force);
    if (!qId) return reply({ error: 'missing_qid', message: '缺少题目编号 qId。' }, 400);

    const row = await env.DB.prepare(
      `SELECT q_id, stage, subject_key, manual_node_id, question_type, stem_text, options_json,
              answer_text, analysis_text, source_file_name, COALESCE(politics_study_json, '') AS politics_study_json
       FROM question_bank WHERE q_id = ? LIMIT 1`
    ).bind(qId).first();
    if (!row) {
      return reply({ error: 'question_not_found', message: '云端题库中未找到该道政治题目。' }, 404);
    }
    if (String(row.subject_key || '').toLowerCase() !== 'politics') {
      return reply({ error: 'not_politics_question', message: '该接口仅支持政治科目题目。' }, 400);
    }

    const existingCheck = inspectSeniorPoliticsEnrichmentQuality({ ...row, stage: 'senior', subject_key: 'politics' });
    if (!force && existingCheck.pass && existingCheck.study?.hasRichData) {
      return reply({
        cached: true,
        generated: false,
        qId,
        politicsStudy: existingCheck.study,
        analysis: String(row.analysis_text || '')
      });
    }

    if (!aiService.isAvailable()) return reply({ error: 'ai_unavailable', message: 'AI 服务暂未启用。' }, 503);

    try {
      const { normStudy, lastReasons } = await generateVerifiedPoliticsStudy(aiService, row, {
        requestId,
        endpoint: path,
        role: accessRole
      });
      if (!normStudy) {
        return reply({
          error: 'ai_incomplete_output',
          message: `AI 返回政治四维解析未达质量门禁（${lastReasons.slice(0, 3).join('；')}），请重试一次。`
        }, 502);
      }

      const summaryAnalysis = buildPoliticsSummaryAnalysis(normStudy);
      const oldAna = String(row.analysis_text || '').trim();
      const finalAnalysis = oldAna.length >= 60 ? oldAna : summaryAnalysis;

      const idemKey = headerIdemKey || (body.requestId ? `pol_enrich:${qId}:${String(body.requestId).slice(0, 64)}` : '');
      const writeRes = await runIdempotentOperation(env.DB, {
        idempotencyKey: idemKey,
        requestId,
        endpoint: path,
        fn: async () => {
          await env.DB.prepare(
            `UPDATE question_bank SET politics_study_json = ?, analysis_text = ? WHERE q_id = ?`
          ).bind(JSON.stringify(normStudy), finalAnalysis, qId).run();
          return {
            cached: false,
            generated: true,
            qId,
            politicsStudy: normStudy,
            analysis: finalAnalysis
          };
        }
      });

      return reply(writeRes.result || {
        cached: false,
        generated: true,
        qId,
        politicsStudy: normStudy,
        analysis: finalAnalysis
      });
    } catch (err) {
      return replyAiServiceError(err, 'politics_enrich_failed', `生成高中政治四维解析失败：${err?.message || ''}`);
    }
  }

  // ==================== 统一流式输出入口（严禁断流后拼接另一模型正文） ====================
  if (path === '/api/v1/ai/stream' && request.method === 'POST') {
    if (!aiService.isAvailable()) return reply({ error: 'ai_unavailable', message: 'AI 服务暂未启用。' }, 503);
    const body = await readJsonBody(request, MAX_SMALL_JSON);
    const allowedStudentTasks = new Set(['question_solve_complex', 'english_enrich_simple', 'english_enrich_complex', 'cutoff_lookup']);
    const requestedTask = String(body.taskType || 'question_solve_complex');
    if (accessRole !== 'admin' && !allowedStudentTasks.has(requestedTask)) {
      return reply({ error: 'forbidden_task_type', message: '普通用户无权指定高成本或管理员任务类型。' }, 403);
    }
    const userText = String(body.userText || body.prompt || '').trim();
    if (!userText && !Array.isArray(body.messages)) {
      return reply({ error: 'missing_prompt', message: '请输入内容后再请求。' }, 400);
    }
    const { stream } = await aiService.generateStream({
      requestId,
      endpoint: path,
      taskType: requestedTask,
      role: accessRole,
      systemPrompt: String(body.systemPrompt || '你是考点消灯学科辅导助手，请严谨准确地解答。').slice(0, 2000),
      messages: Array.isArray(body.messages) ? body.messages : null,
      userText,
      maxOutputTokens: Math.min(4096, Math.max(128, Number(body.maxOutputTokens || 1024))),
      signal: request.signal,
      payloadSummary: { taskType: requestedTask }
    });
    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  }

  // ==================== 高中数学 9 维深度学习题库批量生产与核校落库接口（仅限管理员） ====================
  if (path === '/api/v1/math/inventory' && request.method === 'GET') {
    if (accessRole !== 'admin') {
      return reply({ error: 'forbidden_admin_only', message: '该接口仅限管理员调用。' }, 403);
    }
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const rowsRes = await env.DB.prepare(
      `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type,
              stem_text, options_json, answer_text, analysis_text,
              COALESCE(source_file_name, '') AS source_file_name,
              review_status,
              length(COALESCE(math_study_json, '')) AS math_study_len
       FROM question_bank
       WHERE stage = 'senior' AND subject_key = 'math'
         AND review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')
       ORDER BY rowid ASC`
    ).all();
    const items = (rowsRes?.results || []).map(reviewedBankQuestion).map(r => {
      let opts = [];
      try {
        const parsed = JSON.parse(r.options_json || '[]');
        if (Array.isArray(parsed)) opts = parsed;
      } catch (_) {}
      return {
        qId: r.q_id,
        manualNodeId: r.manual_node_id || '',
        difficulty: r.difficulty || '中等',
        questionType: r.question_type || '解答',
        stem: r.stem_text || '',
        options: opts,
        answer: r.answer_text || '',
        analysis: r.analysis_text || '',
        sourceFileName: r.source_file_name || '',
        reviewStatus: r.review_status || 'unreviewed',
        mathStudyLen: Number(r.math_study_len || 0),
        hasMathStudy: Number(r.math_study_len || 0) > 100
      };
    });
    const aiStatus = await getAdminAiStatus(env.DB, env).catch(() => null);
    return reply({
      total: items.length,
      enrichedCount: items.filter(x => x.hasMathStudy).length,
      items,
      aiStatus
    });
  }

  if (path === '/api/v1/math/generate-9dim' && request.method === 'POST') {
    if (accessRole !== 'admin') {
      return reply({ error: 'forbidden_admin_only', message: '该批量生成接口仅限管理员调用。' }, 403);
    }
    if (!aiService.isAvailable()) {
      return reply({ error: 'ai_unavailable', message: 'AI 服务暂未启用。' }, 503);
    }
    if (env.DB) await ensureD1Tables(env.DB);
    const body = await readJsonBody(request, MAX_SMALL_JSON);
    const mode = body.mode === 'create_for_node' ? 'create_for_node' : 'enrich_existing';
    const rawTargetId = String(body.targetNodeId || body.question?.manualNodeId || '').trim();
    const targetNode = rawTargetId ? findManualNodeById(rawTargetId) : null;
    if (mode === 'create_for_node' && (!targetNode || targetNode.stage !== 'senior' || targetNode.subjectKey !== 'math')) {
      return reply({ error: 'invalid_target_node', message: '目标高中数学目录节点无效。' }, 400);
    }

    const candidateNodes = Array.isArray(body.candidateNodes) ? body.candidateNodes.slice(0, 15) : [];
    const relCands = Array.isArray(body.relatedNodeCandidates) && body.relatedNodeCandidates.length
      ? body.relatedNodeCandidates.slice(0, 8)
      : pickRelatedSeniorMathNodes(targetNode?.nodeId || candidateNodes[0]?.nodeId || 'senior_math_c1_i1', 6);

    const { systemPrompt, userText } = buildMath9DimPrompts({
      mode,
      question: body.question || {},
      targetNode,
      candidateNodes,
      relatedNodeCandidates: relCands,
      existingStems: Array.isArray(body.existingStems) ? body.existingStems : [],
      angleHint: String(body.angleHint || '').trim()
    });

    const allowedCandidateSet = new Set(
      [rawTargetId, ...candidateNodes.map(c => c.nodeId)].filter(Boolean)
    );
    const requireSvg = Boolean(body.requireSvg) || nodeBenefitsFromSvg(targetNode);

    const validateMath9Dim = (rawText) => {
      const parsed = parseMathJsonLenient(rawText);
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, reasons: ['返回内容不是合法 JSON 对象'] };
      }

      if (mode === 'create_for_node') {
        const stem = String(parsed.stem || '').trim();
        const ans = String(parsed.answer || '').trim();
        if (stem.length < 10) return { ok: false, reasons: ['新命制题干 stem 过短或缺失'] };
        if (!ans) return { ok: false, reasons: ['新命制题目缺少标准答案 answer'] };
        if (!hasBalancedKatexDelimiters(stem) || !hasBalancedKatexDelimiters(ans)) {
          return { ok: false, reasons: ['题干或答案存在未闭合的 KaTeX $ 定界符'] };
        }
        const opts = Array.isArray(parsed.options)
          ? parsed.options.map(o => String(o || '').trim()).filter(Boolean)
          : [];
        const qTypeRaw = String(parsed.questionType || (opts.length >= 3 ? '选择' : '解答')).trim();
        const qType = ['选择', '填空', '解答'].includes(qTypeRaw) ? qTypeRaw : (opts.length >= 3 ? '选择' : '解答');
        const diffRaw = String(parsed.difficulty || '中等').trim();
        const diff = ['基础', '中等', '压轴'].includes(diffRaw) ? diffRaw : '中等';
        const rawStudy = parsed.mathStudy || parsed;
        const normStudy = normalizeMathStudy9Dim(rawStudy, {
          nodeId: targetNode.nodeId,
          relatedNodeCandidates: relCands
        });
        const gate = inspectSeniorMath9DimQuality(normStudy, {
          requireSvg,
          rawDiagramSvgProvided: rawStudy?.dim5_standardSolution?.diagramSvg || ''
        });
        if (!gate.pass) return { ok: false, reasons: gate.reasons };
        return {
          ok: true,
          value: {
            mode,
            verifiedNodeId: targetNode.nodeId,
            question: {
              stem,
              options: opts,
              answer: ans,
              analysis: String(parsed.analysis || `${normStudy.dim3_motherModel?.modelName || targetNode.title}：详解见九维解析面板`).trim().slice(0, 600),
              difficulty: diff,
              questionType: qType,
              sourceFileName: String(parsed.sourceLabel || '2025–2026新高考母题精编·考点消灯教研库').trim().slice(0, 120)
            },
            mathStudy: normStudy
          }
        };
      }

      // mode === 'enrich_existing'
      const rawVerifiedId = String(parsed.verifiedNodeId || parsed.mathStudy?.primaryNode?.nodeId || rawTargetId).trim();
      const candNode = rawVerifiedId ? findManualNodeById(rawVerifiedId) : null;
      const finalNodeId = (candNode && candNode.stage === 'senior' && candNode.subjectKey === 'math' && (!allowedCandidateSet.size || allowedCandidateSet.has(candNode.nodeId)))
        ? candNode.nodeId
        : (targetNode?.nodeId || rawTargetId);
      const finalNodeObj = finalNodeId ? findManualNodeById(finalNodeId) : targetNode;
      const rawStudy = parsed.mathStudy || parsed;
      const normStudy = normalizeMathStudy9Dim(rawStudy, {
        nodeId: finalNodeId,
        originalNodeId: rawTargetId,
        relatedNodeCandidates: relCands
      });
      const gate = inspectSeniorMath9DimQuality(normStudy, {
        requireSvg: false,
        rawDiagramSvgProvided: rawStudy?.dim5_standardSolution?.diagramSvg || ''
      });
      if (!gate.pass) return { ok: false, reasons: gate.reasons };
      return {
        ok: true,
        value: {
          mode,
          verifiedNodeId: normStudy.primaryNode.nodeId,
          difficulty: ['基础', '中等', '压轴'].includes(parsed.difficulty) ? parsed.difficulty : null,
          questionType: parsed.questionType ? String(parsed.questionType).trim().slice(0, 12) : null,
          mathStudy: normStudy,
          finalChapterTitle: finalNodeObj?.chapterTitle || '',
          finalNodeTitle: finalNodeObj?.title || ''
        }
      };
    };

    try {
      const gen = await aiService.generate({
        requestId,
        endpoint: path,
        taskType: 'math_study_9dim',
        role: accessRole,
        systemPrompt,
        userText,
        maxOutputTokens: 8192,
        jsonMode: true,
        timeoutMs: 95000,
        maxAttempts: 2,
        signal: request.signal,
        validateFn: validateMath9Dim,
        retryHintBuilder: (reasons) => `\n\n【质量门禁未通过，请逐项修正后重新输出完整纯 JSON】：${reasons.join('；')}。务必保证 LaTeX 反斜杠双写（如 \\\\frac），noteMarkdown 严格 150~200 字，SVG 简洁清晰（<=20图元、完整闭合）！`,
        payloadSummary: { mode, qId: body.question?.qId || '', nodeId: targetNode?.nodeId || rawTargetId }
      });

      return reply({
        generated: true,
        provider: gen.provider,
        model: gen.model,
        estimatedCostUsd: gen.estimatedCostUsd || 0,
        usage: gen.usage || null,
        ...(gen.value || {})
      });
    } catch (err) {
      return replyAiServiceError(err, 'math_9dim_generate_failed', `生成高中数学九维解析失败：${err?.message || ''}`);
    }
  }

  if (path === '/api/v1/math/commit-batch' && request.method === 'POST') {
    if (accessRole !== 'admin') {
      return reply({ error: 'forbidden_admin_only', message: '该批量入库接口仅限管理员调用。' }, 403);
    }
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const body = await readJsonBody(request, 2 * 1024 * 1024);
    const entries = Array.isArray(body.entries) ? body.entries.slice(0, 15) : [];
    if (!entries.length) {
      return reply({ error: 'empty_batch', message: '缺少待入库题目列表。' }, 400);
    }

    const stmts = [];
    const results = [];
    for (const item of entries) {
      if (!item || typeof item !== 'object') continue;
      const op = item.op === 'insert_new' ? 'insert_new' : 'update_existing';
      const nodeId = String(item.manualNodeId || item.mathStudy?.primaryNode?.nodeId || '').trim();
      const node = nodeId ? findManualNodeById(nodeId) : null;
      if (!node || node.stage !== 'senior' || node.subjectKey !== 'math') {
        results.push({ qId: item.qId || '', ok: false, reason: '无效的高中数学节点 ID' });
        continue;
      }
      const studyJson = typeof item.mathStudy === 'string' ? item.mathStudy : JSON.stringify(item.mathStudy || {});
      if (!studyJson || studyJson.length < 200 || studyJson.length > 48 * 1024) {
        results.push({ qId: item.qId || '', ok: false, reason: 'math_study_json 体积异常' });
        continue;
      }

      if (op === 'update_existing') {
        const qId = String(item.qId || '').trim();
        if (!qId) {
          results.push({ qId: '', ok: false, reason: '缺少 qId' });
          continue;
        }
        const difficulty = ['基础', '中等', '压轴'].includes(item.difficulty) ? item.difficulty : null;
        stmts.push(
          env.DB.prepare(
            `UPDATE question_bank
             SET manual_node_id = ?, difficulty = COALESCE(?, difficulty), math_study_json = ?, review_status = 'approved'
             WHERE q_id = ? AND stage = 'senior' AND subject_key = 'math'`
          ).bind(node.nodeId, difficulty, studyJson, qId)
        );
        results.push({ qId, op, manualNodeId: node.nodeId, ok: true });
      } else {
        const stem = String(item.stem || '').trim();
        const answer = String(item.answer || '').trim();
        if (stem.length < 8 || !answer) {
          results.push({ qId: item.qId || '', ok: false, reason: '新题缺少题干或答案' });
          continue;
        }
        const textHash = computeTextHash(stem);
        const semanticSig = computeSemanticSignature(stem);
        const qId = String(item.qId || `qb_math9d_${textHash}_${node.nodeId.replace('senior_math_', '')}`).slice(0, 96);
        const optionsJson = JSON.stringify(Array.isArray(item.options) ? item.options : []);
        const difficulty = ['基础', '中等', '压轴'].includes(item.difficulty) ? item.difficulty : '中等';
        const questionType = String(item.questionType || '解答').trim().slice(0, 12);
        const analysis = String(item.analysis || '').trim() || '九维深度学习解析详见详情面板';
        const sourceFileName = String(item.sourceFileName || '2025–2026新高考母题精编·考点消灯教研库').trim().slice(0, 120);
        stmts.push(
          env.DB.prepare(
            `INSERT OR IGNORE INTO question_bank (
              q_id, stage, subject_key, manual_node_id, difficulty, question_type,
              stem_text, options_json, answer_text, analysis_text, diagram_svg, image_url,
              math_study_json, text_hash, semantic_sig, is_variant, variant_of_id, source_file_name, review_status
            ) VALUES (?, 'senior', 'math', ?, ?, ?, ?, ?, ?, ?, '', '', ?, ?, ?, 0, NULL, ?, 'approved')`
          ).bind(qId, node.nodeId, difficulty, questionType, stem, optionsJson, answer, analysis, studyJson, textHash, semanticSig, sourceFileName)
        );
        results.push({ qId, op, manualNodeId: node.nodeId, ok: true });
      }
    }

    if (!stmts.length) {
      return reply({ committed: 0, results }, 400);
    }
    await env.DB.batch(stmts);
    return reply({
      committed: stmts.length,
      results
    });
  }

  // ==================== 四科（政/地/史/数）通宵题库诊断与一体化生产落库接口（仅限管理员） ====================
  if (path === '/api/v1/admin/bank/4subjects-inventory' && request.method === 'GET') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);

    const [rowsRes, aiStatus] = await Promise.all([
      env.DB.prepare(
        `SELECT subject_key, manual_node_id, substr(stem_text, 1, 80) AS stem_head,
                (CASE WHEN length(COALESCE(math_study_json, '')) > 100 THEN 1 ELSE 0 END) AS hasMathStudy,
                (CASE WHEN length(COALESCE(hist_study_json, '')) > 100 THEN 1 ELSE 0 END) AS hasHistStudy,
                (CASE WHEN length(COALESCE(politics_study_json, '')) > 100 THEN 1 ELSE 0 END) AS hasPoliticsStudy,
                (CASE WHEN length(COALESCE(analysis_text, '')) > 200 THEN 1 ELSE 0 END) AS hasGeoDeep
         FROM question_bank
         WHERE stage = 'senior'
           AND subject_key IN ('math', 'hist', 'geo', 'politics')
           AND review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')`
      ).all(),
      getAdminAiStatus(env.DB, env)
    ]);

    const diag = computeFourSubjectsDiagnostic(rowsRes?.results || []);
    return reply({
      ok: true,
      priorityQueue: diag.priorityQueue,
      nodeMapsBySubject: diag.nodeMapsBySubject,
      budget: aiStatus?.openAi || null
    });
  }

  if (path === '/api/v1/admin/bank/generate-subject-question' && request.method === 'POST') {
    if (!aiService.isAvailable()) {
      return reply({ error: 'ai_unavailable', message: 'AI 服务暂未启用。' }, 503);
    }
    if (env.DB) await ensureD1Tables(env.DB);
    const body = await readJsonBody(request, MAX_SMALL_JSON);
    const subjectKey = String(body.subjectKey || '').trim().toLowerCase();
    const targetNodeId = String(body.targetNodeId || '').trim();
    const qTypePref = String(body.questionTypePreference || '选择').trim() === '解答' ? '解答' : '选择';
    if (!['politics', 'geo', 'hist'].includes(subjectKey)) {
      return reply({ error: 'invalid_subject_key', message: '该接口仅支持 politics / geo / hist。' }, 400);
    }
    const targetNode = targetNodeId ? findManualNodeById(targetNodeId) : null;
    if (!targetNode || targetNode.stage !== 'senior' || targetNode.subjectKey !== subjectKey) {
      return reply({ error: 'invalid_target_node', message: `目标节点 ${targetNodeId} 不属于高中 ${subjectKey}。` }, 400);
    }

    const { taskType, systemPrompt, userText } = buildOvernightSubjectPrompts({
      subjectKey,
      targetNode,
      questionTypePreference: qTypePref,
      existingStems: Array.isArray(body.existingStems) ? body.existingStems : [],
      angleHint: String(body.angleHint || '').trim()
    });

    try {
      const gen = await aiService.generate({
        requestId,
        endpoint: path,
        taskType,
        role: accessRole,
        systemPrompt,
        userText,
        maxOutputTokens: 6144,
        jsonMode: true,
        timeoutMs: 85000,
        maxAttempts: 2,
        signal: request.signal,
        validateFn: (rawText) => validateOvernightGeneratedSubjectPayload(rawText, {
          subjectKey,
          targetNode,
          questionTypePreference: qTypePref
        }),
        retryHintBuilder: (reasons) => `\n\n【门禁未通过，请逐项补全并仅输出合法纯 JSON】：${reasons.join('；')}。务必保证字数、教材册别页码、选项逐项剖析或采分点及背诵小结全部完整，无占位词！`,
        payloadSummary: { subjectKey, nodeId: targetNode.nodeId, qTypePref }
      });

      return reply({
        generated: true,
        provider: gen.provider,
        model: gen.model,
        estimatedCostUsd: gen.estimatedCostUsd || 0,
        usage: gen.usage || null,
        ...(gen.value || {})
      });
    } catch (err) {
      return replyAiServiceError(err, `${subjectKey}_overnight_gen_failed`, `生成高中${subjectKey}母题与解析失败：${err?.message || ''}`);
    }
  }

  if (path === '/api/v1/admin/bank/commit-subject-batch' && request.method === 'POST') {
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);
    const body = await readJsonBody(request, 2 * 1024 * 1024);
    const entries = Array.isArray(body.entries) ? body.entries.slice(0, 15) : [];
    if (!entries.length) {
      return reply({ error: 'empty_batch', message: '缺少待入库题目列表。' }, 400);
    }

    const stmts = [];
    const results = [];
    let skippedDuplicate = 0;

    for (const item of entries) {
      if (!item || typeof item !== 'object') continue;
      const subjectKey = String(item.subjectKey || '').trim().toLowerCase();
      if (!['politics', 'geo', 'hist'].includes(subjectKey)) {
        results.push({ ok: false, reason: `不支持的学科：${subjectKey}` });
        continue;
      }
      const nodeId = String(item.manualNodeId || '').trim();
      const node = nodeId ? findManualNodeById(nodeId) : null;
      if (!node || node.stage !== 'senior' || node.subjectKey !== subjectKey) {
        results.push({ ok: false, reason: `节点 ${nodeId} 与学科 ${subjectKey} 不匹配` });
        continue;
      }

      const stem = String(item.stem || '').trim();
      const options = Array.isArray(item.options) ? item.options.map(String) : [];
      const answer = String(item.answer || '').trim();
      const analysis = String(item.analysis || '').trim();
      const qType = String(item.questionType || (options.length >= 4 ? '选择' : '解答')).trim().slice(0, 12);
      const difficulty = ['基础', '中等', '压轴'].includes(item.difficulty) ? item.difficulty : '中等';
      const sourceFileName = String(item.sourceFileName || '2025–2026新课标高考母题精编·考点消灯教研库').trim().slice(0, 120);

      const histStudyJson = subjectKey === 'hist' && item.histStudy
        ? (typeof item.histStudy === 'string' ? item.histStudy : JSON.stringify(item.histStudy))
        : '';
      const politicsStudyJson = subjectKey === 'politics' && item.politicsStudy
        ? (typeof item.politicsStudy === 'string' ? item.politicsStudy : JSON.stringify(item.politicsStudy))
        : '';

      const gate = validateQuestionQualityGate({
        stage: 'senior',
        subject_key: subjectKey,
        manual_node_id: node.nodeId,
        difficulty,
        question_type: qType,
        stem_text: stem,
        options_json: JSON.stringify(options),
        answer_text: answer,
        analysis_text: analysis,
        hist_study_json: histStudyJson,
        politics_study_json: politicsStudyJson
      }, {
        requirePoliticsEnrichment: subjectKey === 'politics',
        requireHistoryEnrichment: subjectKey === 'hist',
        requireGeoEnrichment: subjectKey === 'geo'
      });

      if (!gate.ok) {
        results.push({ ok: false, manualNodeId: node.nodeId, subjectKey, reason: gate.reasons.slice(0, 3).join('；') });
        continue;
      }

      const textHash = computeTextHash(stem);
      const semanticSig = computeSemanticSignature(stem);
      const dupRow = await env.DB.prepare(
        `SELECT q_id FROM question_bank WHERE stage = 'senior' AND subject_key = ? AND text_hash = ? LIMIT 1`
      ).bind(subjectKey, textHash).first().catch(() => null);
      if (dupRow) {
        skippedDuplicate += 1;
        results.push({ ok: true, skippedDuplicate: true, qId: dupRow.q_id, manualNodeId: node.nodeId, subjectKey });
        continue;
      }

      const shortNode = node.nodeId.replace(`senior_${subjectKey}_`, '');
      const qId = String(item.qId || `qb_${subjectKey}_${textHash}_${shortNode}`).slice(0, 96);
      stmts.push(
        env.DB.prepare(
          `INSERT OR IGNORE INTO question_bank (
            q_id, stage, subject_key, manual_node_id, difficulty, question_type,
            stem_text, options_json, answer_text, analysis_text, diagram_svg, image_url,
            paper_year, paper_region, hist_study_json, politics_study_json,
            text_hash, semantic_sig, is_variant, variant_of_id, source_file_name, review_status
          ) VALUES (?, 'senior', ?, ?, ?, ?, ?, ?, ?, ?, '', '', '2026', '新课标原创母题', ?, ?, ?, ?, 0, NULL, ?, 'approved')`
        ).bind(
          qId,
          subjectKey,
          node.nodeId,
          difficulty,
          qType,
          stem,
          JSON.stringify(options),
          answer,
          analysis,
          histStudyJson,
          politicsStudyJson,
          textHash,
          semanticSig,
          sourceFileName
        )
      );
      results.push({ ok: true, qId, manualNodeId: node.nodeId, subjectKey });
    }

    let committed = 0;
    if (stmts.length) {
      const batchRes = await env.DB.batch(stmts);
      for (const br of (batchRes || [])) {
        committed += Number(br?.meta?.changes || 0);
      }
    }
    return reply({
      ok: true,
      committed,
      skippedDuplicate,
      failed: results.filter(r => !r.ok).length,
      results
    });
  }

  if (path === '/api/v1/admin/art-sprint/generate-chinese-recitation' && request.method === 'POST') {
    if (!aiService.isAvailable()) {
      return reply({ error: 'ai_unavailable', message: 'AI 服务暂未启用。' }, 503);
    }
    if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
    await ensureD1Tables(env.DB);

    const body = await readJsonBody(request, MAX_SMALL_JSON);
    const category = String(body.category || '必背古诗文易错句').trim().slice(0, 40) || '必背古诗文易错句';
    const subTopic = String(body.subTopic || '新高考核心高频考点').trim().slice(0, 200);
    const count = Math.max(5, Math.min(30, Math.trunc(Number(body.count || 25))));
    const shouldCommit = body.commit !== false;
    const rawExisting = Array.isArray(body.existingTitles) ? body.existingTitles : [];
    const normTitleKey = (s) => String(s || '')
      .normalize('NFKC')
      .replace(/[\s，。、“”"''：:（）()《》【】·・!！?？]/g, '')
      .toLowerCase();
    const existingSet = new Set(rawExisting.map(normTitleKey).filter(Boolean));
    const recentAvoidList = rawExisting.slice(-90).map(s => String(s || '').trim()).filter(Boolean);

    const systemPrompt = [
      '你是拥有15年高三毕业班经验的高考语文教研名师，专攻【艺考生文化课百日冲刺】短平快拿分背诵体系。',
      '请严格以纯 JSON 对象输出（不要 Markdown 解释文字，必须含 "items" 数组），格式如下：',
      '{"items":[{"title":"...","prompt_text":"...","content_text":"...","memory_tip":"...","difficulty_tier":"基础"}]}',
      '字段规范：',
      '1. title：简明独特的卡片标题（8~28字），例如《劝学》“故不积跬步”名句默写 / 成语“首当其冲” / 作文素材：敦煌女儿樊锦诗。',
      '2. prompt_text：艺考生自我默写/检验提问句（15~60字）。',
      '3. content_text：核心必背原文、成语辨析结论+误用/正用对比或作文高分万能金句段（30~180字），凝练直接、零废话、可直接朗读背诵。',
      '4. memory_tip：易错字注音辨形、秒杀信号或适用作文主题点拨（15~70字）。',
      '5. difficulty_tier：只能取 "基础" | "中等" | "拔高" 之一。',
      '严格禁止编造不存在的古诗文名句，必须忠实于统编高中语文必背篇目与新高考真题规律。'
    ].join('\n');

    const userText = [
      `请围绕【分类】${category}、【专题方向】${subTopic}，生成严格不重复的 ${count} 条艺考生高频必背卡片（JSON 对象格式）。`,
      recentAvoidList.length
        ? `以下标题已经收录，本次严禁重复或同义改写：${recentAvoidList.join('；')}`
        : ''
    ].filter(Boolean).join('\n\n');

    const parseArtJsonObj = (rawText) => {
      const cleaned = String(rawText || '')
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();
      try {
        const direct = JSON.parse(cleaned);
        if (direct && typeof direct === 'object') return direct;
      } catch (_) {}
      const s = cleaned.indexOf('{');
      const e = cleaned.lastIndexOf('}');
      if (s >= 0 && e > s) {
        try {
          return JSON.parse(cleaned.slice(s, e + 1));
        } catch (_) {}
      }
      return null;
    };

    const minAccepted = Math.max(1, Math.floor(count * 0.75));
    const validateCards = (rawText) => {
      const parsed = parseArtJsonObj(rawText);
      if (!parsed || !Array.isArray(parsed.items)) {
        return { ok: false, reasons: ['返回 JSON 缺少 items 数组'] };
      }
      const seenBatch = new Set();
      const cleanedItems = [];
      for (const it of parsed.items) {
        if (!it || typeof it !== 'object') continue;
        const title = String(it.title || '').normalize('NFKC').replace(/\s+/g, ' ').trim().slice(0, 80);
        const promptText = String(it.prompt_text || '').normalize('NFKC').replace(/\s+/g, ' ').trim().slice(0, 160);
        const contentText = String(it.content_text || '').normalize('NFKC').replace(/[ \t]+/g, ' ').trim().slice(0, 420);
        const memoryTip = String(it.memory_tip || '').normalize('NFKC').replace(/\s+/g, ' ').trim().slice(0, 200);
        const tierRaw = String(it.difficulty_tier || '基础').trim();
        const difficultyTier = ['基础', '中等', '拔高'].includes(tierRaw) ? tierRaw : '基础';
        if (title.length < 2 || contentText.length < 8) continue;
        const tk = normTitleKey(title);
        if (!tk || existingSet.has(tk) || seenBatch.has(tk)) continue;
        seenBatch.add(tk);
        cleanedItems.push({
          title,
          prompt_text: promptText || `请背诵并掌握要点：${title}`,
          content_text: contentText,
          memory_tip: memoryTip,
          difficulty_tier: difficultyTier
        });
      }
      if (cleanedItems.length < minAccepted) {
        return {
          ok: false,
          reasons: [`有效去重条目仅 ${cleanedItems.length} 条，低于要求最低 ${minAccepted} 条（目标 ${count} 条）`]
        };
      }
      return { ok: true, value: cleanedItems.slice(0, count) };
    };

    try {
      const gen = await aiService.generate({
        requestId,
        endpoint: path,
        taskType: 'art_recitation_chinese',
        role: accessRole,
        systemPrompt,
        userText,
        maxOutputTokens: 4096,
        temperature: 0.4,
        jsonMode: true,
        timeoutMs: 45000,
        maxAttempts: 3,
        signal: request.signal,
        validateFn: validateCards,
        retryHintBuilder: (reasons) => `\n\n请按 JSON 格式修正问题并输出足额去重条目：${reasons.join('；')}。`,
        payloadSummary: { category, subTopic, count }
      });

      const items = Array.isArray(gen.value) ? gen.value : [];
      let committedCount = 0;
      const priorityWeight = category.includes('古诗文') ? 95 : (category.includes('成语') ? 88 : 82);

      if (shouldCommit && items.length > 0) {
        const enc = new TextEncoder();
        const stmts = [];
        for (const it of items) {
          const hashInput = `cn::${normTitleKey(it.title)}::${normTitleKey(it.content_text).slice(0, 60)}`;
          const digest = await crypto.subtle.digest('SHA-256', enc.encode(hashInput));
          const contentHash = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
          const itemId = `art_cn_${contentHash.slice(0, 20)}`;
          stmts.push(
            env.DB.prepare(
              `INSERT OR IGNORE INTO art_recitation_bank (
                item_id, subject_key, category, title, prompt_text, content_text, memory_tip,
                difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash
              ) VALUES (?, 'cn', ?, ?, ?, ?, ?, ?, ?, '', '', 'ai_luna', ?)`
            ).bind(
              itemId,
              category,
              it.title,
              it.prompt_text,
              it.content_text,
              it.memory_tip,
              it.difficulty_tier,
              priorityWeight,
              contentHash
            )
          );
        }
        if (stmts.length > 0) {
          const batchRes = await env.DB.batch(stmts);
          for (const r of batchRes || []) {
            committedCount += Number(r?.meta?.changes || 0);
          }
        }
      }

      return reply({
        ok: true,
        category,
        subTopic,
        provider: gen.provider,
        model: gen.model,
        estimatedCostUsd: gen.estimatedCostUsd || 0,
        generatedCount: items.length,
        committedCount,
        items
      });
    } catch (err) {
      return replyAiServiceError(err, 'art_chinese_recitation_failed', `生成语文必背卡片失败：${err?.message || ''}`);
    }
  }

  return reply({ error: 'not_found' }, 404);
}

async function getQbankActor(db, identity) {
  if (!identity?.studentId) return { userId: '', allowedSubjects: null };
  const account = await loadSceneAccount(db, identity.studentId);
  const scoped = identity.role !== 'admin' ? account : null;
  return {
    userId: identity.studentId,
    studentAlias: account.studentAlias || (identity.role === 'admin' ? '管理员' : '学员'),
    account:scoped, studyMode:account.studyMode,
    allowedSubjects:scoped?.sceneMode === 'weekend_burst' ? account.allowedSubjectKeys : null
  };
}

function matchesLearnerScope(account, stage, subjectKey, options) {
  try {
    enforceSceneScope(account,stage,subjectKey,options);
    return true;
  } catch (error) {
    if (error.status === 403) return false;
    throw error;
  }
}

function dispatchMatchesAccount(account, entry) {
  const nodes = entry.nodeIds || [entry.nodeId];
  return nodes.some(id => {
    const node = findManualNodeById(id);
    return node && matchesLearnerScope(account,node.stage,entry.subjectKey,{oneSubject:true});
  });
}

function scopeDispatchForAccount(dispatch, studentId, account) {
  const scoped = scopeDispatchHandoutToStudent(dispatch,studentId);
  if (!scoped) return null;
  const units = (scoped.units || []).filter(unit => dispatchMatchesAccount(account,unit));
  return units.length ? { ...scoped,units,nodeIds:units.map(unit => unit.nodeId) } : null;
}

function qbankScope(actor, input) {
  const scope = enforceSceneScope(actor.account,input.stage,input.subjectKey || input.subject,{bridge:true,nodeId:input.nodeId || undefined});
  return {
    params:{ ...input, stage:scope.stage, subjectKey:scope.subjectKey },
    options:{ ...actor, allowedSubjects:scope.allowedSubjects, allowedNodeIds:scope.allowedNodeIds },
    bankStage:scope.bankStage
  };
}

async function loadStudyPlanForecast(db, options) {
  const data = await getDynamicStudyPlan(db, options);
  return (data?.plans || []).flatMap(entry => {
    const row = entry.plan || entry;
    const subject = row.subjectKey || row.subject;
    if (options.subject && options.subject !== 'all' && subject !== options.subject) return [];
    const progress = entry.progress || row.progress || {};
    const estimated = progress.forecastScore ?? progress.forecast?.estimatedFinalScore;
    if (!Number.isFinite(estimated)) return [];
    return [{
      subject, stage: row.stage,
      label: row.subjectPlan?.label || row.subjectLabel || row.label || subject,
      estimated, maxScore: Number(row.maxScore || 0), targetScore: Number(row.targetScore || 0)
    }];
  });
}

async function lessonBoardStudent(db,value) {
  const studentId = typeof value === 'string' ? value.trim() : '';
  if (!studentId || studentId.length > 96) throw Object.assign(new Error('请选择要查看课次的学员。'),{status:400,code:'student_required'});
  const account = await loadSceneAccount(db,studentId);
  const profile = await db.prepare(`SELECT p.display_alias,p.stage,u.grade_band,u.id account_id,u.membership_status,u.membership_expires_at
    FROM student_profiles p LEFT JOIN users u ON u.student_id=p.student_id WHERE p.student_id=?`).bind(studentId).first();
  if (!profile) throw Object.assign(new Error('未找到该学员。'),{status:404,code:'student_not_found'});
  const legacyActive = profile.membership_status === 'active' &&
    (!profile.membership_expires_at || profile.membership_expires_at > new Date().toISOString());
  const membership = profile.account_id ? await getMembershipAccess(db, {
    sessionAccount: true, role: 'student', accountId: profile.account_id, studentId,
    membershipStatus: legacyActive ? 'active' : 'free', membershipExpiresAt: profile.membership_expires_at
  }) : { premium: false, selfRegistered: false, unrestricted: true };
  const stage = memberStage({ gradeBand: profile.grade_band }, profile.grade_band || account.stage || profile.stage);
  const enrolledSubjects = planningSubjects(account, membership, stage);
  return { studentId,displayAlias:profile.display_alias || '学员',stage:account.stage || profile.stage,gradeBand:profile.grade_band,
    lockedStage:account.lockedStage,learnerCategory:account.learnerCategory,categoryLabel:account.categoryLabel,
    sceneMode:account.sceneMode,subjectKeys:account.subjectKeys,allowedSubjectKeys:account.allowedSubjectKeys,
    enrolledSubjects, allowedSubjects: enrolledSubjects ?? (account.sceneMode === 'weekend_burst' ? account.allowedSubjectKeys : null),
    membership };
}

async function hasLockedStudentCalendar(db, studentId) {
  const [dynamic, legacy] = await Promise.all([
    db.prepare('SELECT 1 AS locked FROM user_subject_plans WHERE user_id=? LIMIT 1').bind(studentId).first()
      .catch(error => { if (/no such table/i.test(error.message)) return null; throw error; }),
    db.prepare(`SELECT 1 AS locked FROM art_student_profiles WHERE student_id=? AND is_demo=0 AND substr(profile_id,1,6)<>'recit_' LIMIT 1`)
      .bind(studentId).first()
  ]);
  return Boolean(dynamic || legacy);
}

async function reservationSignature(db, studentId, lessonId, fallback) {
  const row = await db.prepare(`SELECT COALESCE(NULLIF(r.signature,''),t.display_name) AS signature
    FROM lesson_reservations r JOIN users t ON t.id=r.teacher_id
    WHERE r.lesson_id=? AND r.student_id=?`).bind(lessonId,studentId).first();
  return row?.signature || fallback || '授课老师';
}

async function serveScoreLesson(env,path,options) {
  if (path.endsWith('/lesson-complete')) return reply(await completeDynamicPlanLesson(env.DB,{
    ...options,completedBy:options.admin ? 'teacher' : 'student' }));
  const {stage,lesson} = await getDynamicPlanLesson(env.DB,options);
  const sourceLesson = await buildScoreLessonHandout(env.DB,{ studentId:options.userId,displayName:options.userAlias || options.studentAlias,
    teacherName:await reservationSignature(env.DB,options.userId,lesson.lessonId,options.admin ? options.teacherName : ''),stage,subjectKey:lesson.subjectKey,lesson,
    edition:options.admin ? 'teacher' : 'student' });
  const handout = options.admin ? sourceLesson : worksheet(sourceLesson);
  if (path.endsWith('/preview')) return reply({ok:true,handout});
  if (!env.DOWNLOADS_BUCKET) return reply({error:'downloads_unavailable',message:'讲义下载暂不可用。'},503);
  const docx = buildScoreLessonHandoutDocx({handout});
  await archiveSceneDocx(env,{studentId:options.admin ? 'admin' : options.userId,studentAlias:options.studentAlias,
    docx,fileType:'score_lesson_handout'});
  return replyDocx(docx);
}

function studyPlanStage(requested, scoped) {
  return requested === 'art_culture' && scoped === 'senior' ? requested : scoped;
}

async function adminStudyPlanOptions(db, identity, body, studentId, requireStudent = false) {
  const selected = studentId != null && studentId !== '';
  if (!selected && !requireStudent) {
    return { userId:identity.accountId || identity.studentId || 'admin', body:{...body,stage:memberStage(identity,body.stage)} };
  }
  const student = await lessonBoardStudent(db,studentId);
  const stage = memberStage(student,body.stage || student.stage);
  const subject = dynamicPlanSubject(body);
  const learner = membershipScene(student, student.membership);
  const allowedSubjects = planningSubjects(student, student.membership, stage) ?? student.allowedSubjects;
  if (Array.isArray(allowedSubjects) && (!allowedSubjects.length ||
      (subject && !['total','all','combined'].includes(subject) && !allowedSubjects.includes(subject)))) {
    throw Object.assign(new Error('请在该学员已报名的学科内测算。'), { status:403, code:'subject_not_bound' });
  }
  const scope = enforceSceneScope(learner,stage,subject);
  return { userId:student.studentId, allowedSubjects, enrolledSubjectScope: Array.isArray(allowedSubjects),
    studyMode:student.sceneMode === 'full_time' ? 'full_time' : 'part_time',
    body:{ ...body,stage:studyPlanStage(stage,scope.stage),subject:scope.subjectKey || 'total' } };
}

async function manageStudentPlan(db, identity, body) {
  const { action, plan, studentId } = body || {};
  if (!plan || typeof plan !== 'object' || Array.isArray(plan) || !['preview','commit','catchup','lower'].includes(action)) {
    return reply({error:'invalid_plan_review',message:'请选择有效的计划操作。'},400);
  }
  const { today, startDate, now, userId, ...input } = plan;
  const options = await adminStudyPlanOptions(db,identity,input,studentId,action !== 'preview');
  if (action === 'catchup' || action === 'lower') {
    return reply(await adjustDynamicStudyPlan(db,{ ...options,body:{...options.body,choice:action} }));
  }
  return reply(await generateDynamicStudyPlan(db,{ ...options,
    body:{ ...options.body,delivery:true,confirm:action === 'commit',suggestOnly:false } }));
}

async function adminLessonZip(env,student,body) {
  const rows = body.lessons;
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 8 || rows.some(row => !row?.lessonId) || new Set(rows.map(row => row.lessonId)).size !== rows.length) {
    return reply({error:'invalid_lesson_batch',message:'每次选择 1–8 节不同课次。'},400);
  }
  const entries = [];
  for (const row of rows) {
    const scope = enforceSceneScope(student,row.stage || student.stage,row.subject || row.subjectKey);
    const {stage,lesson} = await getDynamicPlanLesson(env.DB,{ userId:student.studentId,stage:scope.stage,
      subject:scope.subjectKey,planId:row.planId,lessonId:row.lessonId,allowedSubjects:student.allowedSubjects });
    const handout = await buildScoreLessonHandout(env.DB,{ studentId:student.studentId,displayName:student.displayAlias,
      teacherName:await reservationSignature(env.DB,student.studentId,lesson.lessonId,body.teacherName),stage,subjectKey:lesson.subjectKey,lesson,edition:'teacher' });
    const docx = buildScoreLessonHandoutDocx({handout});
    entries.push({name:`${entries.length+1}-${docx.fileName.replace(/[\\/]/g,'_')}`,data:docx.bytes});
  }
  return new Response(buildZipStore(entries),{headers:{ 'Content-Type':'application/zip','Cache-Control':'private, no-store',
    'Content-Disposition':`attachment; filename="lesson-handouts.zip"; filename*=UTF-8''${encodeURIComponent('面授攻坚讲义批量导出.zip')}` }});
}

async function handleDynamicStudyPlan(request, env, url) {
  if (!env.DB) return reply({ error: 'd1_not_configured', message: '学习规划数据暂不可用。' }, 503);
  if (request.method !== 'GET' && !sameOrigin(request, url)) return reply({ error: 'origin_not_allowed' }, 403);
  const identity = await resolveAccessIdentity(request, env, url);
  if (!identity) return reply({ error: 'login_required', message: '登录后可生成和查看个人定量计划。' }, 401);
  if (!['student','admin'].includes(identity.role)) return reply({error:'role_not_allowed',message:'当前角色无权访问该接口。'},403);
  const access = await memberAccess(env.DB, identity);
  if (isMembershipProtectedRoute(url.pathname, request.method)) {
    if (access.selfRegistered && !access.premium) return membershipRequired(reply);
  }
  const actor = await getQbankActor(env.DB, identity);
  const scopedPlan = isScopedMembership(access);
  const learner = membershipScene(actor.account, access);
  const bandFor = stage => memberStage(identity, stage || learner?.lockedStage || identity.gradeBand || 'senior');
  const subjectsFor = stage => planningSubjects(actor.account, access, stage) ?? (scopedPlan
    ? SUBJECT_ORDER[stage === 'junior' ? 'junior' : 'senior'].map(item => item.key).filter(subject => membershipAllows(access, stage, subject))
    : actor.allowedSubjects);
  switch (request.method + ' ' + url.pathname) {
    case 'GET /api/plan/progress': {
      const requestedStage = url.searchParams.get('stage');
      const artRequest = ['art', 'art_culture'].includes(requestedStage) &&
        access.subscriptions.some(grant => grant.allowedBand === 'art');
      const selectedStage = scopedPlan || artRequest ? bandFor(requestedStage) : requestedStage;
      const scope = enforceSceneScope(learner,selectedStage,url.searchParams.get('subject'));
      const { subjectKey } = scope;
      const stage = artRequest ? studyPlanStage(selectedStage, scope.stage) : scope.stage;
      const allowedSubjects = subjectsFor(stage);
      if (scopedPlan && (!allowedSubjects.length || (subjectKey && !['total','all'].includes(subjectKey)))) {
        checkMembershipScope(access, stage, subjectKey);
      }
      return reply(await getDynamicStudyPlan(env.DB, {
        ...actor, stage, subject:subjectKey || undefined, allowedSubjects,
        ...(identity.sessionAccount && identity.membershipStatus !== 'active' ? { reconcile: false } : {})
      }));
    }
    case 'POST /api/plan/generate':
    case 'POST /api/plan/complete-activity':
    case 'POST /api/plan/resolve-lag':
    case 'POST /api/plan/lesson-handout/preview':
    case 'POST /api/plan/lesson-handout/docx':
    case 'POST /api/plan/lesson-complete':
    case 'POST /api/plan/recitation': {
      const input = await readJsonBody(request, MAX_SMALL_JSON);
      if (!input || typeof input !== 'object' || Array.isArray(input)) {
        return reply({ error: 'invalid_plan_request', message: '请提交有效的规划参数。' }, 400);
      }
      const { today, startDate, now, studyMode, userId, studentId, ...body } = input;
      const generating = url.pathname === '/api/plan/generate';
      if (generating && identity.role === 'admin') {
        const options = await adminStudyPlanOptions(env.DB,identity,body,studentId,body.confirm === true);
        return reply(await generateDynamicStudyPlan(env.DB,options));
      }
      if (identity.role === 'student' && url.pathname === '/api/plan/resolve-lag' && body.choice === 'lower') {
        return reply({error:'target_locked',message:'请由家长确认方案并交教务审核。'},403);
      }
      const selectedStage = bandFor(body.stage);
      const allowedSubjects = subjectsFor(selectedStage);
      const requestedSubject = generating ? dynamicPlanSubject(body) : body.subject || body.subjectKey;
      const selectedSubject = !requestedSubject && allowedSubjects?.length === 1 ? allowedSubjects[0] : requestedSubject;
      const scope = enforceSceneScope(learner,selectedStage,selectedSubject);
      const stage = studyPlanStage(selectedStage,scope.stage);
      const groupScope = ['total','all','combined'].includes(selectedSubject);
      const subjectRequired = !['/api/plan/generate', '/api/plan/resolve-lag'].includes(url.pathname);
      if (scopedPlan && (!allowedSubjects.length || (!groupScope && (subjectRequired || selectedSubject)))) {
        checkMembershipScope(access, stage, scope.subjectKey);
      }
      body.stage = stage;
      if (selectedSubject) body.subject = scope.subjectKey;
      const lessonRequest = { ...body,userId:actor.userId,studentAlias:actor.studentAlias,
        subject:scope.subjectKey,allowedSubjects,admin:false,actorId:identity.accountId || actor.userId,lessonReader:env.LESSON_BUSY };
      if (url.pathname.startsWith('/api/plan/lesson-')) return await serveScoreLesson(env,url.pathname,lessonRequest);
      if (url.pathname === '/api/plan/recitation') {
        const rows = await withExplicitRecitationFields(env.DB,await getAssignedPlanRecitations(env.DB,lessonRequest));
        return reply({ok:true,items:rows.map(row => {
          const item = enrichAndOrderRecitationEntry({ ...row,itemId:row.item_id,subjectKey:row.subject_key });
          const cloze = getPresetRecitation(row) || buildClozeForRecitationItem(item);
          return { itemId:row.item_id,subjectKey:row.subject_key,title:row.title,contentText:row.content_text,
            clozeText:cloze.clozeText,clozeAnswers:cloze.answers };
        })});
      }
      const handler = {
        '/api/plan/generate': generateDynamicStudyPlan,
        '/api/plan/resolve-lag': adjustDynamicStudyPlan,
        '/api/plan/complete-activity': completeDynamicPlanActivity
      }[url.pathname];
      return reply(await handler(env.DB, { ...actor, body, allowedSubjects,
        enrolledSubjectScope: Array.isArray(planningSubjects(actor.account, access, stage)),
        lockSavedCalendar:identity.role === 'student' }));
    }
    default:
      return reply({ error: 'not_found' }, 404);
  }
}

async function handleStudentBlindPractice(request, env, url) {
  if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
  if (!['GET', 'POST'].includes(request.method)) return reply({ error: 'method_not_allowed' }, 405);
  if (request.method === 'POST' && !sameOrigin(request, url)) return reply({ error: 'origin_not_allowed' }, 403);
  const identity = await resolveAccessIdentity(request, env, url);
  if (!identity) return reply({ error: 'login_required' }, 401);
  if (!identity.sessionAccount || identity.role !== 'student' || !identity.studentId || identity.trial || identity.shared) {
    return reply({ error: 'student_account_required' }, 403);
  }
  const access = await memberAccess(env.DB, identity);
  if (!access.premium) return qbankAccessRequired(identity);
  const account = membershipScene(await loadSceneAccount(env.DB, identity.studentId), access);
  const permits = (stage, subject, nodeId) =>
    (!isScopedMembership(access) || membershipAllows(access, memberStage(identity, stage), subject)) &&
    matchesLearnerScope(account, stage, subject, { bridge: true, nodeId });
  const studentId = identity.studentId;
  if (request.method==='GET'&&url.searchParams.get('review')==='1') {
    return reply({ok:true,cycles:await variantQueue(env.DB,studentId,permits)},200,{'Cache-Control':'private, no-store'});
  }
  if (request.method === 'GET') return reply(await getStudentBlindOverview(env.DB, { studentId, permits }));
  const body = await readJsonBody(request, MAX_SMALL_JSON);
  if (!['start', 'review', 'retry', 'submit','variant-open','variant-submit'].includes(body?.action) ||
      typeof body.nodeId !== 'string' || !/^[A-Za-z0-9_:-]{1,128}$/.test(body.nodeId)) {
    return reply({ error: 'blind_input_invalid', message: '请选择有效的考点与练习步骤。' }, 400);
  }
  const node = await membershipNode(env.DB, body.nodeId);
  if (!node) return reply({ error: 'node_not_found' }, 404);
  const stage = node.stage === 'junior' ? 'junior' : 'senior';
  const band = memberStage(identity, stage);
  checkMembershipScope(access, band, node.subjectKey);
  enforceSceneScope(account, stage, node.subjectKey, { bridge: true, nodeId: body.nodeId });
  const operation=body.action.startsWith('variant-')?variantSession:runStudentBlindPractice;
  return reply(await operation(env.DB, {
    studentId, node: { nodeId: body.nodeId, stage, subjectKey: node.subjectKey }, body,
    artFoundationOnly: artFoundationMembership(access, band, node.subjectKey)
  }));
}

async function handleQbank(request, env, url, ctx) {
  if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
  if (request.method !== 'GET' && !sameOrigin(request, url)) return reply({ error: 'origin_not_allowed' }, 403);
  const identity = await resolveAccessIdentity(request, env, url);
  const access = await memberAccess(env.DB, identity);
  let actor = await getQbankActor(env.DB, access.premium ? identity : null);
  const input = Object.fromEntries(url.searchParams);
  if (url.pathname === '/api/v1/questions' && (!input.stage || !(input.subjectKey || input.subject))) {
    const selectedId = input.nodeId || input.chapterId || input.volumeId;
    if (selectedId) {
      const node = findManualNodeById(selectedId) || await env.DB.prepare(
        'SELECT stage, subject_key AS subjectKey FROM manual_nodes WHERE node_id = ?'
      ).bind(selectedId).first();
      if (node) {
        input.stage ||= node.stage;
        input.subjectKey ||= input.subject || node.subjectKey;
      }
    }
  }
  if (request.method === 'GET' && url.pathname === '/api/qbank/stats' && identity?.sessionAccount &&
      identity.role === 'student' && !access.premium) {
    const learner = qbankScope(await getQbankActor(env.DB, identity), input);
    return reply(await getQbankStats(env.DB, {
      ...learner.options, stage: learner.bankStage, subject: learner.params.subjectKey, summaryOnly: true
    }));
  }
  const scopedPlan = isScopedMembership(access);
  const stageFor = input => {
    const raw = input?.stage || actor.account?.lockedStage || identity?.gradeBand || 'senior';
    const resolved = memberStage(identity, raw);
    if (scopedPlan && resolved === 'senior') {
      const sub = subjectFor(input);
      if (!membershipAllows(access, 'senior', sub) && membershipAllows(access, 'art', sub)) return 'art_culture';
    }
    return resolved;
  };
  const subjectFor = input => input?.subjectKey || input?.subject || 'math';
  const assertScope = input => checkMembershipScope(access, stageFor(input), subjectFor(input));
  const previewRoute = request.method === 'GET' && ['/api/v1/questions', '/api/qbank/catalog', '/api/qbank/questions', '/api/qbank/question'].includes(url.pathname);
  let membershipMessage = '';
  if (scopedPlan) actor = { ...actor, account: membershipScene(actor.account, access), allowedSubjects: null };
  if (scopedPlan && previewRoute && !membershipAllows(access, stageFor(input), subjectFor(input))) {
    if (input.analysis === '1' && url.pathname === '/api/qbank/question') assertScope(input);
    try { assertScope(input); } catch (error) { membershipMessage = error.message; }
    actor = await getQbankActor(env.DB, null);
  }
  const preview = data => membershipMessage ? { ...data, membershipLocked: true, membershipMessage } : data;
  const scope = qbankScope(actor, scopedPlan && previewRoute ? { ...input, stage: stageFor(input) } : input);
  const { params,options } = scope;
  const practiceOptions = selected => ({ ...selected.options,
    artFoundationOnly: artFoundationMembership(access, selected.params.stage, selected.params.subjectKey) });
  const useTtl = shouldUseIsolateTtlCache(env);
  const qbankCacheKey = (suffix) => `${url.pathname}${url.search}|${actor.userId || 'guest'}|${options.allowedSubjects ? options.allowedSubjects.join(',') : '*'}|${options.allowedNodeIds ? options.allowedNodeIds.length : '*'}|${suffix}`;
  switch (request.method + ' ' + url.pathname) {
    case 'GET /api/qbank/catalog':
      return readWithOptionalEdgeCache(request, ctx, {
        edgeKey: url.href,
        useEdgeCache: !actor.userId && !membershipMessage,
        load: async () => preview(await cachedDbRead(env.DB, qbankCacheKey('cat'), () => listQbankCatalog(env.DB, params, { ...options, enableCache: useTtl }), { useTtl }))
      });
    case 'GET /api/v1/questions':
    case 'GET /api/qbank/questions': {
      const opts = { ...practiceOptions(scope), enableCache: useTtl };
      return readWithOptionalEdgeCache(request, ctx, {
        edgeKey: url.href,
        useEdgeCache: !actor.userId && !membershipMessage,
        load: async () => preview(await cachedDbRead(env.DB, qbankCacheKey(opts.artFoundationOnly ? 'art' : 'std'), () => listQbankQuestions(env.DB, params, opts), { useTtl }))
      });
    }
    case 'GET /api/qbank/question': {
      if (identity?.role === 'student' && actor.userId && input.manualImage !== 'stem') {
        await guardActiveBlindQuestions(env.DB, actor.userId, [input.qId || input.questionId]);
      }
      if (input.manualImage) return getManualQuestionImage(env, params, practiceOptions(scope));
      if (!actor.userId && input.analysis === '1') {
        if (!canUseContentTrial(identity, access)) return qbankAccessRequired(identity);
        if (!canClaimContentTrial(identity, access)) return qbankAccessRequired(identity);
        const trial = contentTrialFor(request, env, identity, 'question_analysis');
        return trial.wrap(reply(await withD1Retry(() => getQbankQuestion(env.DB, params, {
          ...practiceOptions(scope), authorizeAnalysis: trial.check
        }))));
      }
      return reply(preview(await withD1Retry(() => getQbankQuestion(env.DB, params, practiceOptions(scope)))));
    }
    case 'GET /api/qbank/stats': {
      if (input.subjectKey === 'all' || input.subject === 'all') {
        const st = stageFor(input);
        const memberSubs = membershipSubjectKeys(access, st);
        if (Array.isArray(memberSubs) && memberSubs.length === 0) assertScope(input);
        let effectiveAllowed = options.allowedSubjects;
        if (Array.isArray(memberSubs)) {
          effectiveAllowed = Array.isArray(effectiveAllowed)
            ? effectiveAllowed.filter(s => memberSubs.includes(s))
            : memberSubs;
        }
        return reply(await getQbankStats(env.DB, {
          ...options, allowedSubjects: effectiveAllowed, stage: scope.bankStage, subject: 'all'
        }));
      }
      assertScope(input);
      return reply(await getQbankStats(env.DB, {
        ...options, stage:scope.bankStage, subject:params.subjectKey
      }));
    }
    case 'GET /api/qbank/pitfall-handbook': {
      if (!actor.userId) return qbankAccessRequired(identity);
      assertScope(input);
      const stage = stageFor(input);
      const subjectKey = subjectFor(input);
      const { wrongQuestions } = await getQbankStats(env.DB, { ...options, stage: scope.bankStage || 'senior', subject: subjectKey });
      const questions = wrongQuestions.filter(question => subjectKey !== 'en' ||
        (!/听力|听说考试|\blistening\b/i.test(question.questionType) && !String(question.nodeId).startsWith('senior_en_c26'))).slice(0, 120);
      const docx = buildQbankPitfallHandbook({ questions, stage, subjectKey, studentAlias: actor.studentAlias });
      if (canArchiveForStudent(identity)) {
        await archiveStudentFile(env, { ...docx, studentId: identity.studentId, subject: subjectKey, stage,
          category: 'pitfall_handbook', createdByRole: 'student', source: '学员导出' });
      }
      return replyDocx(docx);
    }
    case 'GET /api/qbank/paper':
      if (!actor.userId) return qbankAccessRequired(identity);
      if (scopedPlan && typeof input.paperId === 'string') {
        const paper = await env.DB.prepare('SELECT stage,subject FROM user_qbank_papers WHERE paper_id=? AND user_id=?')
          .bind(input.paperId, actor.userId).first();
        if (paper) assertScope(paper);
      }
      return reply(await getQbankPaper(env.DB, params, { ...options,allowedSubjects:null,
        checkScope:(stage,subject,nodeId) => matchesLearnerScope(actor.account,stage,subject,{bridge:true,nodeId}) }));
    case 'POST /api/qbank/export': {
      if (!actor.userId) return qbankAccessRequired(identity);
      const body = await readJsonBody(request, MAX_SMALL_JSON);
      assertScope(body);
      const selected = qbankScope(actor, scopedPlan ? { ...body, stage: stageFor(body) } : body);
      if (identity?.role === 'student' && Array.isArray(body.questionIds)) {
        await guardActiveBlindQuestions(env.DB, actor.userId, body.questionIds);
      }
      const prepareArchive = canArchiveForStudent(identity) ? file => prepareStudentFileArchive(env, {
        ...file, studentId: identity.studentId, category: 'practice_paper', createdByRole: 'student', source: '学员导出'
      }) : null;
      return reply(await exportQbankPaper(env, selected.params, { ...practiceOptions(selected), prepareArchive,
        ...(prepareArchive ? { privateStudentFileKey, putPrivateStudentFile } : {}),
        membershipScope: scopedPlan ? { band: selected.params.stage, subject: selected.params.subjectKey } : null, origin:url.origin }));
    }
    case 'POST /api/qbank/submit': {
      if (!actor.userId) return qbankAccessRequired(identity);
      const body = await readJsonBody(request, MAX_BODY);
      if (identity?.role === 'student' && Array.isArray(body.answers)) {
        await guardActiveBlindQuestions(env.DB, actor.userId, body.answers.slice(0, 80).map(answer => answer?.questionId));
      }
      let requestScope = body;
      if ((scopedPlan || actor.account?.lockedStage) && body.mode === 'offline_fill' && typeof body.paperId === 'string') {
        const paper = await env.DB.prepare(`SELECT stage,subject FROM user_qbank_papers WHERE paper_id=? AND user_id=?`)
          .bind(body.paperId,actor.userId).first();
        if (paper) requestScope = { ...body,stage:paper.stage,subjectKey:paper.subject };
      }
      assertScope(requestScope);
      const selected = qbankScope(actor, scopedPlan ? { ...requestScope, stage: stageFor(requestScope) } : requestScope);
      const result = await submitQbankPractice(env.DB, {
        statsByBankStage: Boolean(actor.account?.lockedStage),
        requireBlindRetest: identity?.role === 'student' && !identity.shared,
        ...practiceOptions(selected), body,
        checkScope:(stage,subject,nodeId) => {
          if (scopedPlan) {
            checkMembershipScope(access, selected.bankStage === stage ? selected.params.stage : stage, subject);
            if (selected.bankStage !== stage) return false;
          }
          return matchesLearnerScope(actor.account,stage,subject,{bridge:true,nodeId})
            && (!actor.account?.lockedStage || selected.bankStage === stage);
        },
        verifyHandwritingProof: (proof, target) => verifyQbankProof(env.QBANK_PROOF_SECRET, proof, target)
      });
      invalidateWorkerReadCache(env.DB);
      if (result.questionResults.some(answer => answer.isCorrect)) {
        try { result.planProgress = await getDynamicStudyPlan(env.DB, { ...actor,stage:actor.account?.lockedStage || undefined }); }
        catch (error) { console.warn('Study plan progress will refresh on its next read.', error?.message); }
      }
      return reply(result);
    }
    default:
      return reply({ error: 'not_found' }, 404);
  }
}

function qbankAccessRequired(identity) {
  if (identity?.sessionAccount) return identity.role === 'student'
    ? unifiedMembershipRequired(reply, identity) : accountRoleDenied(reply);
  if (identity?.role === 'student' && !identity.trial) return membershipRequired(reply);
  return reply({ error: 'qbank_access_required', message: '解锁学习权益后可查看题目解析、作答及导出试卷。' }, identity ? 403 : 401);
}

async function handleParentPortal(request, env, url) {
  if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
  const identity = await resolveAccessIdentity(request, env, url);
  if (!identity) return reply({ error: 'login_required', message: '请先登录家长账号。' }, 401);
  if (identity.role !== 'parent' || !identity.accountId) return reply({ error: 'parent_account_required', message: '请使用家长账号进入交付中心。' }, 403);
  if (request.method === 'POST' && !sameOrigin(request, url)) return reply({ error: 'origin_not_allowed' }, 403);
  const route = `${request.method} ${url.pathname}`;
  if (route === 'GET /api/parent/students') {
    const students = await listParentStudents(env.DB, identity, 'parent');
    return reply({ ok: true, students: students.map(student => ({ studentId: student.studentId,
      displayName: student.studentAlias || student.displayName || '学员', category: student.categoryLabel,
      gradeBand: student.gradeBand || student.stage, membershipStatus: student.membershipStatus })) });
  }
  if (route === 'POST /api/parent/bind') return bindParentAccount(request, env, identity, { reply, readJsonBody });
  const diagnosisPath = {
    'GET /api/parent/diagnoses': '/api/v1/enrollment/diagnoses',
    'POST /api/parent/diagnoses/claim': '/api/v1/enrollment/claim-diagnosis',
    'POST /api/parent/diagnoses/upload': '/api/public/enrollment/diagnose'
  }[route];
  if (diagnosisPath) {
    if (!identity.sessionAccount) return accountRoleDenied(reply);
    if (request.method === 'POST' && identity.membershipStatus === 'archived') return unifiedMembershipRequired(reply, identity);
    const input = route.endsWith('/claim') ? await readJsonBody(request.clone(), 8192) : {};
    const student = await requireParentStudent(env.DB, identity, input?.studentId || url.searchParams.get('studentId'), 'parent');
    return enrollmentApi.handleEnrollmentRequest(request, env, {
      identity, path: diagnosisPath, ownerStudentId: student.studentId, legacyOwnerId: student.accountId,
      contentTrial: contentTrialFor(request, env, identity, 'exam_diagnose',
        { studentId: student.studentId, accountId: student.accountId })
    });
  }
  if (!['GET /api/parent/report', 'POST /api/parent/sign', 'POST /api/parent/sign-report', 'POST /api/parent/report/docx'].includes(route)) {
    return reply({ error: 'parent_route_not_found' }, 404);
  }
  const input = request.method === 'POST' ? await readJsonBody(request, MAX_SMALL_JSON) : { studentId: url.searchParams.get('studentId') };
  const student = await requireParentStudent(env.DB, identity, input?.studentId, 'parent');
  const scope={...scopeForFamily(student),periodStart:input?.periodStart||url.searchParams.get('periodStart')||''};
  if (route === 'POST /api/parent/sign' || route === 'POST /api/parent/sign-report') {
    if (identity.sessionAccount && identity.membershipStatus === 'archived') return unifiedMembershipRequired(reply, identity);
    return reply({ ok: true, signature: await signParentReport(env.DB, scope, identity, { kind: 'weekly', ...input }) });
  }
  const { snapshots, phaseSnapshots, ...report } = await loadParentReport(env.DB, scope, identity.accountId);
  if (route === 'POST /api/parent/report/docx') {
    if (identity.sessionAccount && identity.membershipStatus !== 'active') return unifiedMembershipRequired(reply, identity);
    if (!report.hasLearningData) return reply({ error: 'family_report_empty', message: '学员完成一次练习或保存计划后即可导出周报。' }, 409);
    return replyDocx(buildFamilyReportDocx(report));
  }
  await requireParentStudent(env.DB,identity,student.studentId,'parent');
  return reply({ok:true,report:{...report,studentId:student.studentId}},200,{'Cache-Control':'private, no-store'});
}

async function handleTeacherPortal(request, env, url) {
  if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
  if (request.method !== 'GET' && !sameOrigin(request, url)) return reply({ error: 'origin_not_allowed' }, 403);
  const actor = await resolveAccessIdentity(request, env, url);
  if (!actor) return reply({ error: 'login_required', message: '请登录授课老师账号。' }, 401);
  if (actor.role !== 'teacher') return reply({ error: 'teacher_role_required', message: '请登录授课老师账号。' }, 403);
  if (['/api/teacher/art-round-progress','/api/teacher/art-subject-level','/api/teacher/art-classic-plan'].includes(url.pathname)) {
    if (env.ART_COORDINATION!=='1') return reply({error:'not_found'},404);
    if (actor.shared || actor.trial || actor.courseSandbox || request.headers.get('Sec-Fetch-Site')==='cross-site') return reply({error:'forbidden'},403);
    const write=request.method==='POST', round=url.pathname.endsWith('art-round-progress');
    if ((!write&&request.method!=='GET')||(write&&round)) return reply({error:'method_not_allowed'},405);
    const body=write?await readJsonBody(request,16384):Object.fromEntries(url.searchParams);
    if(!body?.studentId)return reply({error:'student_required'},422);
    const db=env.DB.withSession?.('first-primary')||env.DB;
    const answer=round?await getTeacherRoundProgress(db,actor,body.studentId):
      url.pathname.endsWith('art-classic-plan')?await teacherClassicPlan(db,actor,body,write):await teacherSubjectLevel(db,actor,body,write);
    return reply(answer,200,{'Cache-Control':'private, no-store'});
  }
  await ensureD1Tables(env.DB);
  const route = `${request.method} ${url.pathname}`;
  if (request.method === 'GET') {
    const studentId = url.searchParams.get('studentId') || '';
    switch (route) {
      case 'GET /api/teacher/roster': {
        const roster=await loadTeacherRoster(env.DB,actor);
        const [variantTodos,teachNext]=await Promise.all([teacherVariantTodos(env.DB,actor,roster.students),reteachQueue(env.DB,actor,roster.students)]);
        return reply({ok:true,...roster,variantTodos,teachNext},200,{'Cache-Control':'private, no-store'});
      }
      case 'GET /api/teacher/stage-review': return reply(await teacherPhase(env.DB,actor,Object.fromEntries(url.searchParams)),200,{'Cache-Control':'private, no-store'});
      case 'GET /api/teacher/day': return reply(await ownTeachingDay(env.DB,actor,Object.fromEntries(url.searchParams),env.LESSON_BUSY),200,{'Cache-Control':'private, no-store'});
      case 'GET /api/teacher/variant': return reply(await teacherVariant(env.DB,actor,Object.fromEntries(url.searchParams)),200,{'Cache-Control':'private, no-store'});
      case 'GET /api/teacher/art-load': return reply(await teacherWorkload(env.DB,actor,Object.fromEntries(url.searchParams),false,env));
      case 'GET /api/teacher/reviews': return reply(await pendingTeacherReviews(env,actor,studentId),200,{'Cache-Control':'private, no-store'});
      case 'GET /api/teacher/student': {
        const data=await loadTeacherStudent(env.DB,actor,studentId);
        if (data.closeLights) {
          const row=await env.DB.prepare('SELECT * FROM user_lesson_plans WHERE user_id=? AND lesson_id=?').bind(studentId,data.closeLights.lessonId).first();
          if (row) data.closeLights.usage=await completionCheck(env.DB,row,{reader:env.LESSON_BUSY,teacherId:actor.accountId});
        }
        return reply({ok:true,...data,...(env.ART_COORDINATION==='1'?{artCoordination:true}:{})},200,{'Cache-Control':'private, no-store'});
      }
      case 'GET /api/teacher/deeptutor': {
        const target = new URL(url);
        target.pathname = '/api/v1/deeptutor/sessions';
        return handleDeepTutorQa(request, env, target, { resolveAccessIdentity, readJsonBody, reply, replyDocx, sameOrigin });
      }
      case 'GET /api/teacher/lesson/preview': {
        const lessonId = url.searchParams.get('lessonId');
        const scoped = await buildTeacherLesson(env.DB, actor, studentId, lessonId);
        const { handout, lesson, row, artKickoff } = scoped;
        await markTeacherLessonViewed(env.DB, actor, row);
        const [closeLights, latestOutcomes,revision] = await Promise.all([readTeacherLessonClosure(env.DB, scoped),
          getTeacherLessonOutcomes(env.DB, studentId, lessonId),gradeRevision(env.DB,lessonId)]);
        const usage=await completionCheck(env.DB,row,{reader:env.LESSON_BUSY,teacherId:actor.accountId});
        if (closeLights) closeLights.usage=usage;
        return reply({ ok: true, usage, handout,revision,bookingVersion:row.booking_version||'',date:row.lesson_date, lesson: { lessonId, status: lesson.status, completedAt: lesson.completedAt,
          startTime:lesson.startTime, endTime:lesson.endTime, teacherId:lesson.teacherId,
          teacherName:lesson.teacherName, signature:lesson.signature },
          artKickoff, closeLights, latestOutcomes, delivery: await deliveryState(env.DB, actor, scoped) });
      }
      default: return reply({ error: 'teacher_route_not_found' }, 404);
    }
  }
  if (request.method !== 'POST') return reply({ error: 'teacher_route_not_found' }, 404);
  const input = await readJsonBody(request);
  if (!input || typeof input !== 'object' || Array.isArray(input)) return reply({ error: 'invalid_teacher_request' }, 400);
  const { studentId, lessonId, subjectKey, nodeIds } = input;
  switch (route) {
    case 'POST /api/teacher/stage-review': return reply(await teacherPhase(env.DB,actor,input,true));
    case 'POST /api/teacher/day': return reply(await ownTeachingDay(env.DB,actor,input,env.LESSON_BUSY,true));
    case 'POST /api/teacher/variant': return reply(await teacherVariant(env.DB,actor,input,true));
    case 'POST /api/teacher/art-load': return reply(await teacherWorkload(env.DB,actor,input,true,env));
    case 'POST /api/teacher/reviews': return reply(await applyTeacherReview(env,actor,input));
    case 'POST /api/teacher/acceptance': return reply({ ok: true, ...(await recordTeacherAcceptance(env.DB, actor, input,env.LESSON_BUSY)) });
    case 'POST /api/teacher/feedback': return reply(await recordTeacherFeedback(env.DB, actor, input));
    case 'POST /api/teacher/lesson/complete': return reply({ ok: true, ...(await confirmTeacherLesson(env.DB, actor, studentId, lessonId,input,env.LESSON_BUSY)) });
    case 'POST /api/teacher/lesson/close-lights': return reply({ ok: true, closeLights: await closeTeacherLessonLights(env.DB, actor, input,env.LESSON_BUSY) });
    case 'POST /api/teacher/lesson/student-docx':
    case 'POST /api/teacher/lesson/dispatch':
    case 'POST /api/teacher/lesson/release': {
      const scoped = await buildTeacherLesson(env.DB, actor, studentId, lessonId);
      return handleMaterial(env, actor, scoped, input, url.pathname.split('/').at(-1),
        teacherLink(actor, 'l.user_id', 'l.subject'), replyDocx, reply);
    }
    case 'POST /api/teacher/lesson/kickoff/docx': {
      const handout = await buildArtLesson1Kickoff(env.DB, actor, { studentId, subjectKey, lessonId });
      const docx = buildArtLesson1KickoffDocx({ handout });
      await archiveSceneDocx(env, { studentId: actor.studentId, studentAlias: docx.profileName, docx, fileType: ART_LESSON1_KICKOFF_TYPE });
      return replyDocx(docx);
    }
    case 'POST /api/teacher/lesson/docx':
    case 'POST /api/teacher/burst/docx': {
      const burst = route.includes('/burst/');
      const docx = burst ? await teacherBurstWord(env.DB, actor, studentId, subjectKey, nodeIds)
        : await teacherLessonWord(env.DB, actor, studentId, lessonId);
      if (docx.row) await markTeacherLessonViewed(env.DB, actor, docx.row);
      return replyDocx(docx);
    }
    default: return reply({ error: 'teacher_route_not_found' }, 404);
  }
}

const ENROLLMENT_PUBLIC_PATHS = new Set([
  '/api/public/enrollment/catalog',
  '/api/public/enrollment/diagnose',
  '/api/public/enrollment/trial-handout',
  '/api/public/enrollment/sample',
  '/api/public/enrollment/handout',
  '/api/public/enrollment/share',
  ...enrollmentApi.QUICK_ENROLLMENT_PUBLIC_PATHS
]);
const ENROLLMENT_ACCOUNT_PATHS = new Map([
  ['/api/v1/enrollment/claim-diagnosis', 'POST'],
  ['/api/v1/enrollment/diagnoses', 'GET']
]);

const HTML_ENTRIES = new Set([
  '/', '/login', '/register', '/admin', '/student', '/teacher', '/parent', '/knowledge', '/qbank', '/deeptutor',
  '/burst', '/full-time', '/exam-photo-diagnosis', '/brochure', '/xiaodeng-preview',
  '/public/enrollment', '/public/offline-recitation'
]);

function isHtmlNavigation(request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false;
  const path = new URL(request.url).pathname;
  return !path.startsWith('/api/') && (HTML_ENTRIES.has(path.replace(/\/$/, '') || '/') ||
    /\.html$/i.test(path) || /(?:^|[\s,])text\/html(?:[\s,;]|$)/i.test(request.headers.get('Accept') || ''));
}

function withoutHtmlCacheValidators(request) {
  if (!request.headers.has('If-None-Match') && !request.headers.has('If-Modified-Since')) return request;
  const headers = new Headers(request.headers);
  headers.delete('If-None-Match');
  headers.delete('If-Modified-Since');
  return new Request(request, { headers });
}

const worker = {
  async scheduled(controller, env) {
    if (controller?.cron === WEEKLY_BACKUP_CRON) {
      await writeWeeklyD1Backup(env, controller.scheduledTime);
      return;
    }
    if (!env.DB) return;
    const [memberships, reports, cleanups, weekly] = await Promise.allSettled([
      archiveExpiredMemberships(env.DB), captureArtParentReports(env, controller?.scheduledTime ?? Date.now()),
      resumeStudentCleanups(env.DB, env), activateWeeklyHandovers(env.DB, controller?.scheduledTime ?? Date.now())
    ]);
    if (controller?.cron === '5 * * * *') {
      try { await fiveCron(env.DB,controller.scheduledTime??Date.now()); }
      catch { console.warn('Daily planning deferred'); }
    }
    if (weekly.status === 'rejected' || weekly.value.blocked) console.error('Weekly handover requires review');
    if (cleanups.status === 'rejected' || !cleanups.value) console.error('Student deletion cleanup still pending');
    if (reports.status === 'rejected') console.error('Art parent snapshots failed', reports.reason?.name || 'Error');
    if (memberships.status === 'rejected') throw memberships.reason;
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'POST') {
      try {
        const denied = await checkAction(request,env,url,{cookieSession,resolveAccessIdentity,reply,sameOrigin});
        if (denied) return denied;
      } catch (error) { return accountServiceFailure(reply,error); }
    }
    if (['/student/math-ledger','/admin/math-stage','/teacher/math-review','/api/v1/math-mark','/api/v1/math-ledger','/api/v1/math-stage'].includes(url.pathname))
      return attachToMath(request,env,await mathLedger(request,env,url,readJsonBody),checkEnglish);
    if(url.hostname==='mrxu.uk'&&/^\/student-cockpit\/?$/.test(url.pathname)&&['GET','HEAD'].includes(request.method))
      return new Response(null,{status:302,headers:{'Cache-Control':'private, no-store',Location:'/student/cockpit'+url.search}});
    if (englishPath(url.pathname)) return url.hostname==='mrxu.uk'?englishRoute(request,env,url):new Response(null,{status:404});
    if (url.pathname===SIX_PATH) return handleSix(request,env,url,{readJsonBody,handleApiV1,ctx});
    if (/^\/student\/cockpit\/?$/.test(url.pathname) && request.method==='GET') {
      const shell=await pilotShell(request,env,url,await cockpitRoute(request,env,url));
      return url.hostname==='mrxu.uk'?decorateEnglish(request,env,shell,'student'):shell;
    }
    // Check this GET-only preview with a read-only session before membership maintenance.
    if (url.pathname === '/api/v1/cockpit/five/preview') return cockpitRoute(request,env,url);
    if (isLibraryPath(url.pathname)) return handleLibrary(request,env,url,{readJsonBody,resolveAccessIdentity});
    if (url.pathname.startsWith('/api/') && !['/api/auth/logout','/api/auth/login','/api/auth/session'].includes(url.pathname) && request.headers.get('Cookie')?.includes('mrxu_session=')) {
      try {
        if ((await cookieSession(request,env.DB))?.role==='market') return accountRoleDenied(reply);
      } catch (error) {return accountServiceFailure(reply,error)}
    }
    const protectedExport=env.CONTENT_LIBRARY_EXPORT_POLICY==='per-item'&&await guardTeachingExport(request,env,url,{resolveAccessIdentity,reply,readJsonBody});
    if(protectedExport)return protectedExport;
    if (isSeniorMathHandoutPath(url.pathname)) {
      return handleSeniorMathHandouts(request, env, url, { verifyStudentAdminCode, readJsonBody, sameOrigin });
    }
    if (isArtReferralPath(url.pathname)) {
      return handleArtReferral(request, env, url, { resolveAccessIdentity, readJsonBody, reply, sameOrigin });
    }
    if (url.pathname.startsWith(ART_GUEST_COURSE_PREFIX + '/')) {
      return handleArtGuestCourse(request, env, url, { loadSceneAccount, readJsonBody, replyDocx,
        sameOrigin, decodeImage, validateHandwritingGrade, waitUntil: ctx?.waitUntil ? work => ctx.waitUntil(work) : undefined });
    }
    if (isArtGuestTrialPath(url.pathname)) {
      return handleArtGuestTrial(request, env, url, { readJsonBody, reply, sameOrigin });
    }
    const artGuestTrial = await serveArtGuestTrial(request, env, url);
    if (artGuestTrial) return artGuestTrial;
    const artEnrollment = await serveArtEnrollment(request, env, url);
    if (artEnrollment) return artEnrollment;
    if (/^\/backups(?:\/|$)/i.test(url.pathname)) {
      return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
    }
    if (isParentShareApiPath(url.pathname) || isParentSharePage(url)) {
      return handleParentShare(request, env, url, { resolveAccessIdentity, readJsonBody, reply, sameOrigin });
    }
    if (isArtParentApiPath(url.pathname)) {
      return handleArtParentApi(request, env, { resolveAccessIdentity, readJsonBody, sameOrigin });
    }
    if (isMainSiteHost(url) && /^\/parent\/?$/.test(url.pathname) && ['GET', 'HEAD'].includes(request.method)) {
      const identity = await Promise.resolve(cookieSession(request, env.DB)).catch(() => null);
      // Family-code access is a compact reader. Account actions require the full parent workspace.
      if (!identity && url.searchParams.get('redeem') !== '1' && url.searchParams.get('sign') !== 'weekly' && env.ASSETS?.fetch) {
        const asset = await env.ASSETS.fetch(new Request(new URL('/public/parent-learning', url), { method: request.method }));
        const headers = new Headers(asset.headers);
        headers.set('Cache-Control', 'private, no-store');
        headers.set('Referrer-Policy', 'no-referrer');
        headers.set('X-Robots-Tag', 'noindex, nofollow');
        return new Response(asset.body, { status: asset.status, headers });
      }
    }
    if (GLOBAL_SEARCH_PATHS.has(url.pathname)) return handleGlobalSearch(request, env, url, ctx);
    if (url.pathname.startsWith('/api/v1/cockpit/') || /^\/(admin|teacher|student)\/cockpit\/?$/.test(url.pathname)) {
      const shell=await cockpitRoute(request,env,url);
      const staff=url.hostname==='mrxu.uk'&&/^\/(admin|teacher)\/cockpit\/?$/.exec(url.pathname);
      return staff?decorateEnglish(request,env,shell,staff[1]):shell;
    }
    const workspace = await guardWorkspace(request, env, url).catch(error=>accountServiceFailure(reply,error));
    if (workspace) return attachToWorkspace(request,env,await workspaceLink(request,env,url,workspace),checkEnglish);
    if (isContentFeedbackPath(url.pathname)) {
      try {
        return await handleContentFeedback(request, env, url, { resolveAccessIdentity, getMembershipAccess, reply, replyDocx,
          readJsonBody, sameOrigin });
      } catch (error) {
        if (error.status) return reply({ error: error.code || 'content_request_failed', message: error.message }, error.status);
        console.error('Content feedback request failed', error?.name || 'Error');
        return reply({ error: 'content_feedback_unavailable', message: '笔记与反馈服务暂不可用，请稍后重试。' }, 503);
      }
    }
    if (url.pathname === '/api/student/blind-practice') {
      try {
        return await handleStudentBlindPractice(request, env, url);
      } catch (error) {
        if (error.status) return reply({ error: error.code, message: error.message }, error.status);
        console.error('Student blind practice unavailable', error?.message || '');
        return reply({ error: 'blind_practice_unavailable', message: '变式盲测暂时无法打开，请稍后再试。' }, 503);
      }
    }
    if (isR2BackupApiPath(url.pathname)) return handleR2BackupApi(request, env, url, { resolveAccessIdentity, reply });
    if (url.pathname === '/api/student/review-queue') {
      return handleStudentReviewQueue(request, env, url, { resolveAccessIdentity, reply });
    }

    if (env.ART_COORDINATION==='1' && isArtMaterialsPath(url.pathname)) {
      if (!['POST','GET'].includes(request.method)) return reply({error:'method_not_allowed'},405);
      if (request.headers.get('Sec-Fetch-Site')==='cross-site'||(request.method==='POST'&&!sameOrigin(request,url))) return reply({error:'origin_not_allowed'},403);
      const owner=await resolveAccessIdentity(request,env,url);
      if (!owner || owner.courseSandbox) return reply({error:'login_required'},401);
      return handleArtMaterials(request,env,owner);
    }
    if (env.ART_COORDINATION==='1' && url.pathname.startsWith(CLASSICS_PREFIX)) {
      return handleClassics(request,env,url,{reply,readJsonBody,resolveAccessIdentity,loadSceneAccount,sameOrigin});
    }
    if (url.pathname === '/api/admin/art-classic-plan') {
      const headers = { 'Cache-Control': 'private, no-store' };
      if (env.ART_COORDINATION !== '1') return reply({ error: 'not_found' }, 404, headers);
      if (!['GET', 'POST'].includes(request.method)) {
        return reply({ error: 'method_not_allowed' }, 405, { ...headers, Allow: 'GET, POST' });
      }
      if (request.headers.get('Sec-Fetch-Site') === 'cross-site' || (request.method === 'POST' && !sameOrigin(request, url))) {
        return reply({ error: 'origin_not_allowed' }, 403, headers);
      }
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503, headers);
      const identity = await resolveAccessIdentity(request, env, url);
      const actor = identity?.sessionAccount && identity.role === 'admin' ? identity
        : await verifyStudentAdminCode(request, env) ? { role: 'admin', accountId: 'admin', studentId: 'admin' } : null;
      if (!actor) return reply({ error: 'admin_required', message: '请以管理员身份登录后继续。' }, identity ? 403 : 401, headers);
      try {
        const write = request.method === 'POST';
        const body = write ? await readJsonBody(request, 16384) : Object.fromEntries(url.searchParams);
        if (!body || typeof body !== 'object' || Array.isArray(body) || !body.studentId) {
          return reply({ error: 'student_required', message: '请指定学员。' }, 422, headers);
        }
        const db = env.DB.withSession?.('first-primary') || env.DB;
        return reply(await adminClassicPlan(db, actor, body, write), 200, headers);
      } catch (error) {
        return reply({ error: error.code || 'art_classic_invalid', message: error.status ? error.message : '暂时无法处理古诗文设置，请稍后重试。' }, error.status || 503, headers);
      }
    }
    const unified = await handleUnifiedAccountApi(request, env, url, { resolveAccessIdentity, getSessionAccount, readJsonBody,
      reply, sameOrigin, verifyStudentAdminCode, invalidateWorkerReadCache });
    if (unified) return unified;
    if (url.pathname === '/api/art/120d/study-guide') url.pathname = ART_120D_API_PREFIX + 'study-guide';
    const closedQuiz = /^\/api\/art\/(100d|120d)\/(quiz(?:\/(?:active|abandon))?|submit|result)$/.exec(url.pathname);
    if (closedQuiz) {
      const prefix = closedQuiz[1] === '100d' ? ART_100D_API_PREFIX : ART_120D_API_PREFIX;
      url.pathname = prefix + closedQuiz[2];
    }
    if (url.pathname.startsWith(ART_100D_API_PREFIX)) {
      return afterCourse(handleArt100d(request, env, url, { resolveAccessIdentity, loadSceneAccount, readJsonBody, reply, sameOrigin,
        decodeImage, checkTrialAllowance, withTrialAllowance }),request,env,url,ctx,'recite');
    }
    if (url.pathname === ART_120D_EXPLANATION_BUILD_PATH) {
      return handleArt120dExplanationBuild(request, env, url, { sameOrigin, reply, readJsonBody });
    }
    if (url.pathname.startsWith(ART_120D_API_PREFIX)) {
      return afterCourse(handleArt120d(request, env, url, { resolveAccessIdentity, loadSceneAccount, sameOrigin, reply,
        readJsonBody, decodeImage, validateHandwritingGrade, checkTrialAllowance, withTrialAllowance,
        waitUntil: ctx?.waitUntil ? work => ctx.waitUntil(work) : undefined }),request,env,url,ctx,'foundation');
    }
    if (url.pathname === ART_STUDY_CYCLE_API) {
      try {
        return await handleArtStudyCycle(request, env, url, { resolveAccessIdentity, loadSceneAccount, reply });
      } catch (error) {
        console.error('Art study cycle unavailable', error?.name || 'Error');
        return reply({ error: 'art_cycle_unavailable', message: '教学周历暂不可用。' }, 503, { 'Cache-Control': 'private, no-store' });
      }
    }
    if (url.pathname.startsWith('/api/v1/art-learning/')) {
      return afterCourse(handleArtLearning(request,env,url,{resolveAccessIdentity,loadSceneAccount,readJsonBody,reply,sameOrigin}),
        request,env,url,ctx,'review');
    }
    if (url.pathname.startsWith(ART_WEEKLY_API_PREFIX) || url.pathname.startsWith(ADMIN_ART_WEEKLY_API_PREFIX)) {
      return handleArtWeekly(request, env, url, { resolveAccessIdentity, loadSceneAccount, sameOrigin, reply, replyDocx,
        readJsonBody, decodeImage, validateHandwritingGrade });
    }
    if (url.pathname.startsWith(GAOKAO_WEEKLY_API_PREFIX) || url.pathname.startsWith(ADMIN_GAOKAO_WEEKLY_API_PREFIX)) {
      try {
        return await handleArtGaokaoWeekly(request, env, url, { resolveAccessIdentity, loadSceneAccount, sameOrigin, reply });
      } catch (error) {
        console.error('Gaokao weekly unavailable', error?.name || 'Error');
        return reply({ error: 'gaokao_weekly_unavailable', message: '全科周考暂时无法读取，请稍后重试。' }, 503,
          { 'Cache-Control': 'private, no-store' });
      }
    }
    if (url.pathname.startsWith(ART_TEACHING_API_PREFIX)) {
      return handleArtTeaching(request, env, url, { resolveAccessIdentity, loadSceneAccount, sameOrigin, reply, replyDocx,
        readJsonBody, decodeImage, validateHandwritingGrade });
    }
    if (url.pathname.startsWith(ART_MOCK_API_PREFIX) || url.pathname.startsWith(ADMIN_ART_MOCK_API_PREFIX)) {
      return handleArtMock(request, env, url, { resolveAccessIdentity, sameOrigin, reply, readJsonBody });
    }
    if (url.pathname.startsWith('/api/') && !ENROLLMENT_PUBLIC_PATHS.has(url.pathname) && !GLOBAL_SEARCH_PATHS.has(url.pathname)) {
      const session = cookieSession(request, env.DB);
      if (session !== undefined) {
        let identity;
        try { identity = await resolveAccessIdentity(request, env, url); }
        catch (error) { return accountServiceFailure(reply,error); }
        if (identity) {
          const denied = guardUnifiedApi(identity, url.pathname, request.method, reply);
          if (denied) return denied;
        }
      }
    }
    if (url.pathname === '/sw.js' && ['GET', 'HEAD'].includes(request.method)) {
      const asset = await env.ASSETS.fetch(new Request(new URL('/public/sw.js', url), { method: request.method }));
      const headers = new Headers(asset.headers);
      headers.set('Cache-Control', 'no-cache');
      headers.set('Service-Worker-Allowed', '/');
      return new Response(asset.body, { status: asset.status, headers });
    }
    const offlineRecitation = '/api/v1/art-sprint/recitation/offline/';
    const selfClaim = url.pathname === '/api/v1/art-sprint/recitation/claim';
    if (selfClaim || url.pathname.startsWith(offlineRecitation)) {
      const action = selfClaim ? 'claim' : url.pathname.slice(offlineRecitation.length);
      const method = ['pack', 'summary'].includes(action) ? 'GET' : selfClaim || ['sync', 'grade'].includes(action) ? 'POST' : '';
      if (!method) return reply({ error: 'recitation_route_not_found' }, 404);
      if (request.method !== method) return reply({ error: 'method_not_allowed' }, 405, { Allow: method });
      if (!sameOrigin(request, url)) return reply({ error: 'origin_not_allowed' }, 403);
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      try {
        const actor = await resolveAccessIdentity(request, env, url);
        if (!actor) return reply({ error: 'login_required' }, 401);
        if (actor.role !== 'student' || !actor.studentId || actor.shared || actor.trial) {
          return reply({ error: 'student_account_required' }, 403);
        }
        const expectedAccount = request.headers.get('X-Mrxu-Offline-Account');
        if (expectedAccount && expectedAccount !== (actor.accountId || actor.studentId)) {
          return reply({ error: 'account_session_changed' }, 403);
        }
        const access = await memberAccess(env.DB, actor);
        if (!access.premium) return membershipRequired(reply);
        if (action === 'pack') await ensureStudentRowForWallet(env.DB, actor.studentId);
        const account = await loadSceneAccount(env.DB, actor.studentId);
        const offlineBand = memberStage(actor, account.lockedStage || actor.gradeBand || account.stage || 'senior');
        const offlineAccount = { ...membershipScene(account, access), stage: offlineBand,
          ...(isScopedMembership(access) ? { membershipSubjects: SUBJECT_ORDER[offlineBand === 'junior' ? 'junior' : 'senior']
            .map(item => item.key).filter(subject => membershipAllows(access, offlineBand, subject)) } : {}) };
        if (action === 'summary') return reply(await recitationSummary(env.DB, actor.studentId, offlineAccount));
        if (action === 'pack') return reply(await loadOfflineRecitationPack(env.DB, actor.studentId, offlineAccount));
        const body = await readJsonBody(request, MAX_SMALL_JSON);
        if (body.studentId && body.studentId !== actor.studentId) return reply({ error: 'student_mismatch' }, 403);
        if (selfClaim) {
          if (typeof body.itemId !== 'string' || !body.itemId.trim() || body.itemId.length > 160 ||
              Object.keys(body).some(key => !['itemId', 'profileId', 'studentId'].includes(key))) {
            return reply({ error: 'invalid_recitation_claim' }, 400);
          }
          await ensureStudentRowForWallet(env.DB, actor.studentId, account.studentAlias || '学员');
          const assigned = await assignSceneRecitation(env.DB, { studentId: actor.studentId, account: offlineAccount,
            profileId: String(body.profileId || ''), itemId: body.itemId.trim(), selfClaim: true });
          return reply({ ok: true, ...assigned });
        }
        const result = await syncOfflineRecitation(env.DB, actor.studentId, offlineAccount, body,
          profileId => syncRecitationVerificationLights(env.DB, profileId, 'passed'), undefined,
          { online: action === 'grade' });
        return result.error ? reply({ error: result.error, message: result.feedback, missing: result.missing }, result.status) : reply(result);
      } catch (error) {
        return reply({ error: error.code || 'offline_recitation_unavailable' }, error.status || 503);
      }
    }
    const enrollmentPage = await serveEnrollmentPage(request, env, url);
    if (enrollmentPage) return enrollmentPage;

    const enrollmentAccountMethod = ENROLLMENT_ACCOUNT_PATHS.get(url.pathname);
    if (enrollmentAccountMethod || ENROLLMENT_PUBLIC_PATHS.has(url.pathname)) {
      try {
        const canResolveIdentity = enrollmentAccountMethod === request.method || enrollmentApi.QUICK_ENROLLMENT_PUBLIC_PATHS.includes(url.pathname) ||
          (['/api/public/enrollment/diagnose', '/api/public/enrollment/share', '/api/public/enrollment/sample',
            '/api/public/enrollment/quick-start', '/api/public/enrollment/quick-submit', '/api/public/enrollment/handout',
            '/api/public/enrollment/trial-handout'].includes(url.pathname));
        const identity = canResolveIdentity && sameOrigin(request, url)
          ? await resolveAccessIdentity(request, env, url)
          : null;
        return await enrollmentApi.handleEnrollmentRequest(request, env, {
          identity, contentTrial: contentTrialFor(request, env, identity, 'exam_diagnose'),
          waitUntil:ctx?.waitUntil?.bind(ctx)
        });
      } catch (error) {
        console.error('Enrollment request failed', error?.code || error?.name || 'Error');
        return reply({ error: 'enrollment_unavailable', message: '招生诊断服务暂不可用，请稍后重试。' }, 503);
      }
    }

    if (url.pathname.startsWith('/api/') && cookieSession(request, env.DB) === undefined &&
        isRbacAccessCode(request.headers.get('X-Paper-Access-Code'))) {
      let actor;
      try { actor = await resolveAccessIdentity(request, env, url); }
      catch (error) { return accountServiceFailure(reply,error); }
      if (actor && ['teacher','parent'].includes(actor.role) && !allowedIsolatedRoleApi(actor.role, url.pathname, request.method)) {
        return reply({ error: 'role_not_allowed', message: '当前角色无权访问该接口。' }, 403);
      }
    }

    if (url.pathname === '/api/workbench/notices') {
      if (request.method !== 'GET') return reply({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
      if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
      try {
        const actor = await resolveAccessIdentity(request, env, url);
        if (!actor) return reply({ error: 'login_required' }, 401);
        const notices = await loadWorkbenchNotices(env.DB, actor);
        return notices ? reply(notices) : reply({ error: 'role_not_allowed' }, 403);
      } catch (error) {
        if (error.status) return reply({ error: error.code, message: error.message }, error.status);
        console.error('Workbench notices unavailable', error?.name || 'Error', error?.message || '');
        return reply({ error: 'workbench_notices_unavailable' }, 503);
      }
    }

    if (isStudentFileArchivePath(url.pathname)) {
      return handleStudentFileArchive(request, env, url, { resolveAccessIdentity, reply });
    }

    if (url.pathname.startsWith('/api/teacher/')) {
      try {
        return await handleTeacherPortal(request, env, url);
      } catch (error) {
        if (error.status) return reply({ error: error.code || 'teacher_request_failed', message: error.message }, error.status);
        console.error('Teacher workspace request failed', error?.stack || error);
        return reply({ error: 'teacher_request_failed', message: '暂时无法读取授课工作台，请稍后重试。' }, 500);
      }
    }

    if (url.pathname.startsWith('/api/parent/')) {
      try {
        return await handleParentPortal(request, env, url);
      } catch (error) {
        if (error.status) return reply({ error: error.code || 'parent_request_failed', message: error.message }, error.status);
        console.error('Parent portal request failed', error?.stack || error);
        return reply({ error: 'parent_request_failed', message: '暂时无法读取家长交付中心，请稍后重试。' }, 500);
      }
    }

    if (url.pathname.startsWith('/api/plan/')) {
      try {
        return await handleDynamicStudyPlan(request, env, url);
      } catch (error) {
        if (error.status) return reply({ error: error.code || 'plan_request_failed', message: error.message }, error.status);
        console.error('Study plan request failed', error?.stack || error);
        return reply({ error: 'plan_request_failed', message: '暂时无法完成定量规划，请稍后重试。' }, 500);
      }
    }

    if (url.pathname.startsWith('/api/qbank/') || url.pathname === '/api/v1/questions') {
      try {
        return await handleQbank(request, env, url, ctx);
      } catch (error) {
        if (error.trialResponse) return error.trialResponse;
        if (error.status) return reply({ error: error.code || 'qbank_request_failed', message: error.message }, error.status);
        console.error('QBank request failed', error?.stack || error);
        return reply({ error: 'qbank_request_failed', message: '题库暂时无法完成请求，请稍后重试。' }, 500);
      }
    }

    if (url.pathname === '/api/paper/status') {
      const hasOpenAi = Boolean(env.OPENAI_API_KEY);
      return reply({
        available: enabled(env),
        model: hasOpenAi ? (env.OPENAI_MODEL_LUNA || 'gpt-6-luna') : MODEL,
        providerPriority: hasOpenAi ? 'openai_first_with_cloudflare_fallback' : 'cloudflare_only',
        requiresAccessCode: true,
        localPreviewAllowed: isLocalhost(url) && !hasConfiguredAccessCode(env),
        message: enabled(env)
          ? '仅提取印刷题干结构，所有结果请由老师人工复核。'
          : '网站内识图 AI 服务尚未启用，可先使用离线结构录入或手工打卡。'
      });
    }

    if (url.pathname === '/api/paper/analyze' || url.pathname === '/api/v1/papers/analyze') {
      return handlePaperAnalyze(request, env, url);
    }

    if (url.pathname === HANDWRITING_PATH || url.pathname.startsWith(HANDWRITING_IMAGE_PATH)) {
      try {
        const access = await getMembershipAccess(env.DB, await resolveAccessIdentity(request, env, url));
        if (access.selfRegistered && !access.premium) return membershipRequired(reply);
        return url.pathname === HANDWRITING_PATH
          ? await handleHandwritingVerification(request, env, url)
          : await handleHandwritingImage(request, env, url);
      } catch (err) {
        return reply({ error: err.code || (err.status ? err.message : 'handwriting_request_failed'),
          ...(err.code ? { message: err.message } : {}) }, err.status || 500);
      }
    }

    if (url.pathname.startsWith('/api/v1/') || url.pathname.startsWith('/api/notes/') || url.pathname.startsWith('/api/english/') || url.pathname.startsWith('/api/history/') || url.pathname.startsWith('/api/politics/')) {
      try {
        return await handleApiV1(request, env, url, ctx);
      } catch (err) {
        if (url.pathname.startsWith('/api/v1/knowledge/') && (!err.status || err.status>=500)) {
          return reply({error:'knowledge_unavailable',message:'知识库服务暂不可用，请稍后重试。'},503);
        }
        return reply({ error: err.code || 'server_error', ...(err.code && err.status && err.status<500 ? {message:err.message} : {}) }, err.status || 500);
      }
    }

    if (url.pathname === '/target-plan') return targetPlan(request,env,url);
    return env.ASSETS.fetch(request);
  }
};

export default {
  scheduled: worker.scheduled,
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if(url.search.startsWith('?v=sha256-')) {
      const prior=await priorSiteAsset(request,env,url);
      if(prior)return prior;
    }
    if (isPublicHome(request, url)) {
      const account = hasSiteSession(request) && request.method === 'GET'
        ? await Promise.resolve(cookieSession(request, env.DB, { readOnly: true })).catch(() => null) : null;
      return publicHome(request, env, url, account?.role);
    }

    const navigation = isHtmlNavigation(request);
    const response = await attachExportGrant(request,env,await worker.fetch(navigation ? withoutHtmlCacheValidators(request) : request, env, ctx));
    const html = /^text\/html(?:;|$)/i.test(response.headers.get('Content-Type') || '');
    if (!html && !(navigation && response.status >= 300 && response.status < 400)) {
      return staticAssetCache(request, response, url);
    }
    if (html) {
      const publicArt = await publicArtGuestShell(request, response, url);
      const page = publicArt || response;
      // Keep the edge from injecting scripts into pages with their own CSP.
      if (page.headers.has('Content-Security-Policy') && page.headers.get('Cache-Control') === 'private, no-store') {
        const headers = new Headers(page.headers);
        headers.set('Cache-Control', 'private, no-store, no-transform');
        return new Response(page.body, { status: page.status, statusText: page.statusText, headers });
      }
      if (publicArt) return publicArt;
    }
    if (html && response.headers.get('Cache-Control') === 'private, no-store' &&
        response.headers.get('Referrer-Policy') === 'no-referrer') return response;
    if (html && url.hostname === 'art.mrxu.uk' && response.status === 200 &&
        (url.pathname === '/' || url.pathname === '/index.html')) return response;
    const headers = new Headers(response.headers);
    headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    headers.set('Pragma', 'no-cache');
    headers.delete('ETag');
    headers.delete('Last-Modified');
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }
};
