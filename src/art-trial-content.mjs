import { getMembershipAccess, membershipAllows, membershipSubjectKeys, normalizeMembershipSubject } from './membership-api.mjs';
import { rejectOtherArtQuiz } from './art-study-locks.mjs';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function artCourseStudentAccess(db, actor, loadSceneAccount) {
  if (actor?.role !== 'student' || !actor.studentId || actor.shared || actor.trial || actor.studentId === 'stu_v2_local') return null;
  const access = await getMembershipAccess(db, actor);
  if (membershipSubjectKeys(access, 'art')?.length === 0) return null;
  if (['art', 'art_culture'].includes(actor.gradeBand) || access.subscriptions.some(grant => grant.allowedBand === 'art')) return access;
  const scene = await loadSceneAccount(db, actor.studentId);
  return scene?.learnerCategory === 'art_full' || scene?.stage === 'art_culture' ? access : null;
}

export function artTrialImagePath(url, route, subject, id) {
  if (!url) return '';
  const filename = url.split('/').at(-1);
  if (!/^[a-f0-9]{64}\.webp$/.test(filename)) return '';
  return route + '/images/' + filename + '?' + new URLSearchParams({ subject, id });
}

export async function serveArtTrialItem(request, env, url, db, services, content) {
  const { resolveAccessIdentity, loadSceneAccount, checkTrialAllowance, withTrialAllowance, reply } = services;
  const respond = (body, status = 200, headers = {}) => reply(body, status, { ...NO_STORE, ...headers });
  const filename = url.pathname.startsWith(content.route + '/images/') ? url.pathname.slice(content.route.length + 8) : '';
  const subject = url.searchParams.get('subject');
  const id = url.searchParams.get('id');
  const image = url.pathname !== content.route;
  const methods = image ? ['GET', 'HEAD'] : ['GET'];
  if (!methods.includes(request.method)) return respond({ error: 'method_not_allowed' }, 405, { Allow: methods.join(', ') });
  if (request.headers.get('Sec-Fetch-Site') === 'cross-site') return respond({ error: 'origin_not_allowed' }, 403);
  if (content.published && !await content.published(db)) {
    return respond({ error: 'curriculum_unavailable', message: '体验资料正在准备，请稍后打开。' }, 503);
  }
  if (!subject && !image && !id) return respond({ subjects: content.subjects });
  if (!content.subjects.some(entry => entry.key === subject)) return respond({ error: 'invalid_trial_subject', message: '请选择体验科目。' }, 400);
  if (!image && id === null) return respond({ items: await content.list(db, subject) });
  if (!id || id.length > 256 || (image && !/^[a-f0-9]{64}\.webp$/.test(filename))) return respond({ error: 'trial_item_not_found' }, 404);

  const row = await content.find(db, subject, id);
  if (!row) return respond({ error: 'trial_item_not_found' }, 404);
  const imageKind = image ? content.imageKind(row, filename) : null;
  if (image && !imageKind) return respond({ error: 'image_not_found' }, 404);

  const actor = await resolveAccessIdentity(request, env, url);
  const checkQuiz = async () => {
    if (actor?.role === 'student' && actor.studentId && !actor.shared && !actor.trial) {
      const primary = env.DB?.withSession ? env.DB.withSession('first-primary') : db;
      await rejectOtherArtQuiz(primary, actor.studentId);
    }
  };
  await checkQuiz();
  const access = await artCourseStudentAccess(db, actor, loadSceneAccount);
  const paid = Boolean(access && membershipAllows(access, 'art', subject)) ||
    Boolean(!actor?.shared && !actor?.trial && ['admin', 'teacher'].includes(actor?.role));
  if (!checkTrialAllowance || !withTrialAllowance) return respond({ error: 'trial_unavailable' }, 503);
  const allowance = await checkTrialAllowance(request, env, {
    stage: 'art', subjectKey: normalizeMembershipSubject(subject), module: content.module, itemId: id, paid,
    accountId: actor?.sessionAccount && actor.role === 'student' ? actor.accountId : undefined,
    revisitOnly: image
  });
  if (allowance.response) return allowance.response;
  if (!image) {
    const item = await content.item(db, row);
    await checkQuiz();
    return withTrialAllowance(respond({ item, ...(!paid ? { trial: true } : {}) }), allowance);
  }
  const response = await content.image(request, env, filename, imageKind, respond);
  try {
    await checkQuiz();
    return withTrialAllowance(response, allowance);
  } catch (error) {
    await response.body?.cancel();
    throw error;
  }
}
