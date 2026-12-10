(() => {
  'use strict';

  const store = () => window.MingshiV2Store;
  const api = () => window.MingshiV2Api;
  const app = () => window.MingshiV2App;
  const esc = text => api().escapeHtml(text);
  const methodLabels = { self: '快速自评点亮', quiz: '15分钟自主快测', upload: '上传试卷/错题诊断' };
  const views = new Map();
  let regionData;
  let regionRequest;

  function currentGoal(state) {
    const saved = state.goalPlanning?.[state.stage] || state.goalPlanning;
    if (!saved?.stage || saved.stage === state.stage) return saved || {};
    return {};
  }

  function numeric(value) {
    if (value === '' || value === null || value === undefined) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function makeDraft(state, goal) {
    const profile = goal.profile || {};
    return {
      province: profile.province || '湖北省',
      city: profile.city || '武汉市',
      track: profile.track || '物理类',
      localMaxScore: profile.localMaxScore || (state.stage === 'junior' ? 680 : 750),
      targetSchoolName: profile.targetSchoolName || '',
      targetCutoffScore: profile.targetCutoffScore ?? '',
      artExamType: profile.artExamType || 'unified',
      artFormulaPreset: profile.artFormulaPreset || 'province_default',
      artMajorScore: profile.artMajorScore ?? '',
      artMajorMax: profile.artMajorMax || 300,
      artCultureWeight: profile.artCultureWeight || 0.5,
      artMajorWeight: profile.artMajorWeight || 0.5
    };
  }

  function getView(state, goal) {
    const key = [state.studentId, state.sceneCategory || state.activeScene, state.stage, Boolean(state.scenePreview)].join('/');
    if (!views.has(key)) views.set(key, { calculatorOpen: false, method: '', draft: null });
    const ui = views.get(key);
    if (!ui.draft || (!ui.draftDirty && ui.goalProfile !== goal.profile)) {
      ui.goalProfile = goal.profile;
      ui.draft = makeDraft(state, goal);
      ui.customMax = Boolean(goal.profile?.localMaxScore);
    }
    return ui;
  }

  function examType(stage) {
    return { junior: 'zhongkao', senior: 'gaokao_culture', art_culture: 'gaokao_art' }[stage];
  }

  function regionsForStage(stage) {
    if (!regionData) return {};
    if (stage === 'art_culture') return regionData.artProvinceFormulas || {};
    return stage === 'junior' ? (regionData.zhongkao || {}) : (regionData.gaokaoProvinces || {});
  }

  function locationKey(state, draft) {
    return [state.stage, draft.province, draft.city, draft.track].join('/');
  }

  async function loadLocation(ui, state, rerender) {
    if (ui.locationLoading || ui.location === locationKey(state, ui.draft)) return;
    ui.locationLoading = true;
    ui.locationError = '';
    rerender();
    try {
      if (!regionData) {
        regionRequest ||= api().requestJson('/api/v1/bootstrap', { timeoutMs: 12000 })
          .then(data => {
            if (!data.regions) throw new Error('地区参考数据暂不可用。');
            regionData = data.regions;
          }).finally(() => { regionRequest = null; });
        await regionRequest;
      }
      const draft = ui.draft;
      const regions = regionsForStage(state.stage);
      if (!regions[draft.province] && Object.keys(regions).length) draft.province = Object.keys(regions)[0];
      const area = regions[draft.province];
      if (state.stage === 'junior' && !area?.cities?.[draft.city]) draft.city = Object.keys(area?.cities || {})[0] || '';
      if (state.stage === 'senior' && !area?.tracks?.includes(draft.track)) draft.track = area?.tracks?.[0] || '物理类';
      const response = await api().requestJson('/api/v1/regions/schools', {
        method: 'POST',
        body: { sprintSubType: examType(state.stage), province: draft.province, city: draft.city, track: draft.track }
      });
      ui.schools = response.schools || [];
      ui.formula = response.formula;
      if (!ui.customMax && response.localMaxScore) draft.localMaxScore = response.localMaxScore;
      ui.location = locationKey(state, draft);
    } catch (error) {
      ui.locationError = error.message || '地区参考读取失败，仍可手动填写目标线。';
    } finally {
      ui.locationLoading = false;
      rerender();
    }
  }

  function select(name, label, choices, selected, disabled = false) {
    return `<label>${label}<select class="v2-select" name="${name}" ${disabled ? 'disabled' : ''}>
      ${choices.map(([value, text]) => `<option value="${esc(value)}" ${value === selected ? 'selected' : ''}>${esc(text)}</option>`).join('')}
    </select></label>`;
  }

  function scoreField(name, label, value, { min = 0, max = 1000, required = true, raw = false } = {}) {
    const score = numeric(value);
    const displayed = raw || score === null ? value : Math.round(score);
    return `<label>${label}<input class="v2-input" name="${name}" type="number" inputmode="${raw ? 'decimal' : 'numeric'}" data-planning-score="${!raw}"
      min="${min}" max="${max}" step="${raw ? 'any' : '1'}" value="${esc(displayed)}" ${required ? 'required' : ''}></label>`;
  }

  function renderCalculator(state, ui) {
    const art = state.stage === 'art_culture';
    const draft = ui.draft;
    const regions = regionsForStage(state.stage);
    const regionKeys = Object.keys(regions);
    const area = regions[draft.province];
    const cities = Object.keys(area?.cities || {});
    const tracks = area?.tracks || ['物理类', '历史类'];
    const pairs = items => items.map(item => [item, item]);
    const schools = ui.schools || [];
    const presets = Object.entries(regionData?.artPresetRatios || { province_default: { label: '按所选省份默认折算比例' } });
    const result = ui.calculated;
    return `<details class="foundation-calc" ${ui.calculatorOpen ? 'open' : ''}>
      <summary>${art ? '按省份、院校和专业分换算' : '按省份和目标院校设分'}</summary>
      <div class="foundation-calc-form" id="foundationCalcForm">
        <fieldset class="foundation-fields" ${ui.calculating || ui.locationLoading ? 'disabled' : ''}>
          ${select('province', '省份', pairs(regionKeys.length ? regionKeys : [draft.province]), draft.province, ui.locationLoading)}
          ${state.stage === 'junior' && cities.length ? select('city', '城市', pairs(cities), draft.city, ui.locationLoading) : ''}
          ${state.stage === 'senior' ? select('track', '报考类别', pairs(tracks), draft.track, ui.locationLoading) : ''}
          ${select('schoolRef', '院校参考', [['', '选择参考院校或手动填写'], ...schools.map(school =>
            [school.name, `${school.name} · ${art ? school.avgCombined : numeric(school.avg) === null ? '—' : Math.round(Number(school.avg))} 分`])], schools.some(s => s.name === draft.targetSchoolName) ? draft.targetSchoolName : '', ui.locationLoading)}
          <label>目标院校<input class="v2-input" name="targetSchoolName" value="${esc(draft.targetSchoolName)}" maxlength="100" required></label>
          ${scoreField('targetCutoffScore', art ? '目标综合分' : '目标录取参考分', draft.targetCutoffScore, { min: 1, raw: art })}
          ${scoreField('localMaxScore', art ? '文化满分' : '当地总满分', draft.localMaxScore, { min: 1 })}
          ${art ? `${select('artExamType', '专业成绩来源', [['unified','联考'],['school','校考']], draft.artExamType)}
            ${scoreField('artMajorScore', draft.artExamType === 'school' ? '校考专业分' : '联考专业分', draft.artMajorScore, { raw: true })}
            ${scoreField('artMajorMax', '专业满分', draft.artMajorMax, { min: 1 })}
            ${select('artFormulaPreset', '文化 / 专业权重', presets.map(([id, preset]) => [id, preset.label]), draft.artFormulaPreset)}
            ${draft.artFormulaPreset === 'custom' ? `
              ${scoreField('artCultureWeight', '文化权重', draft.artCultureWeight, { min: 0.1, max: 100, raw: true })}
              ${scoreField('artMajorWeight', '专业权重', draft.artMajorWeight, { min: 0.1, max: 100, raw: true })}` : ''}` : ''}
        </fieldset>
        ${ui.locationLoading ? '<p role="status">正在读取地区与院校参考数据…</p>' : ''}
        ${ui.locationError ? `<p role="status">${esc(ui.locationError)}</p>` : ''}
        ${ui.formula?.label ? `<p>${esc(ui.formula.label)}。请以院校当年公布的规则与分数线为准。</p>` : ''}
        <div class="foundation-actions"><button type="button" class="v2-btn" data-foundation-calculate ${ui.calculating || ui.locationLoading ? 'disabled' : ''}>
          ${ui.calculating ? '正在计算…' : art ? '计算文化课最低目标分' : '核算目标与差距'}</button>
        </div>
        <div data-foundation-result aria-live="polite">
          ${result ? `<div class="foundation-calculation">
            <strong>${art ? '文化课最低目标分' : '目标分'} ${result.targetScore} 分</strong>
            ${result.calculation?.formulaDisplay ? `<p>${esc(result.calculation.formulaDisplay)}</p>` : ''}
            ${result.schoolFloor ? `<p>院校文化课参考线 ${Math.round(result.schoolFloor)} 分。</p>` : ''}
            ${!result.achievable ? '<p role="status">当前目标超过所填满分对应的可达范围。请核对分数与权重。</p>' : ''}
            <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" data-foundation-apply
              ${!result.achievable ? 'disabled' : ''}>用作目标总分</button>
          </div>` : ''}
        </div>
      </div>
    </details>`;
  }

  function scopedStats(state) {
    if (isJuniorMathOnly(state)) return store().getStageOverviewStats('junior', 'math');
    if (state.activeScene !== 'weekend_burst') return store().getStageOverviewStats(state.stage);
    return store().getStageOverviewStats(state.stage, state.selectedSubject || 'math');
  }

  function isJuniorMathOnly(state) {
    return state.stage === 'junior' && state.selectedSubject === 'math' && (!state.lockedStage || store().getJuniorMathBridge?.());
  }

  function selectMethod(state, method) {
    if (Object.hasOwn(methodLabels, method)) getView(state, currentGoal(state)).method = method;
  }

  function renderSetup(root, state, { subjectKey } = {}) {
    const ui = getView(state, currentGoal(state));
    const allowStage = !state.lockedStage;
    const stageOptions = { junior: '初中', senior: '高中', art_culture: '艺考生文化课' };
    root.innerHTML = `${allowStage ? `<label class="foundation-plan-stage">规划学段 <select class="v2-select" data-planning-stage>
      ${Object.entries(stageOptions).map(([key, label]) => `<option value="${key}"${key === state.stage ? ' selected' : ''}>${label}</option>`).join('')}
    </select></label>` : ''}<div data-foundation-planner></div>`;
    root.querySelector('[data-planning-stage]')?.addEventListener('change', event => store().setStage(event.target.value));
    window.MingshiV2Modules.ModuleDynamicPlan.renderSetup(root.querySelector('[data-foundation-planner]'), state, {
      subjectKey,
      mountConverter: state.stage !== 'junior' ? (host, adapter) => mountCalculator(host, state, ui, adapter) : undefined
    });
  }

  function render(root, state, options = {}) {
    const ui = getView(state, currentGoal(state));
    const artMock = window.MingshiV2Components?.ArtMock;
    const stats = scopedStats(state);
    const juniorMath = isJuniorMathOnly(state);
    const strategicProtection = state.sceneCategory === 'art_full' || !state.lockedStage;
    const subjectKeys = juniorMath ? ['math'] : state.activeScene === 'weekend_burst' ? [state.selectedSubject || 'math'] : undefined;
    const rerender = () => {
      if (root.isConnected) render(root, store().getState(), options);
      else if (store().getState().activeModule === 'lights') app()?.renderApp();
    };
    const closeMethod = () => { ui.method = ''; rerender(); root.querySelector('[data-foundation-method]')?.focus(); };

    root.innerHTML = `<div class="scene-foundation">
      <div class="foundation-methods" role="group" aria-label="冷启动定级">
        ${Object.entries(methodLabels).map(([id, label]) => `<button type="button" class="foundation-method" data-foundation-method="${id}"
          aria-expanded="${ui.method === id}" aria-controls="foundationMethodPanel">${label}</button>`).join('')}
        ${artMock?.artStudent(state) ? '<button type="button" class="foundation-method" data-foundation-art-mock>模考定级</button>' : ''}
      </div>
      <div class="foundation-method-panel" id="foundationMethodPanel" ${ui.method ? '' : 'hidden'}></div>
      <p class="foundation-denominator" role="status">
        <span>${juniorMath ? '初中数学 · ' : ''}已绿 ${stats.green} / 有效考点 ${stats.total}</span>
        ${strategicProtection && !juniorMath ? `<span>战略弃考灰灯锁定 ${stats.lockedGray} 个，已从分母剔除。</span>` : ''}
      </p>
      <div data-foundation-lights></div>
      ${options.renderExtra ? '<div data-foundation-extra></div>' : ''}
    </div>`;

    root.querySelectorAll('[data-foundation-method]').forEach(button => button.addEventListener('click', () => {
      ui.method = ui.method === button.dataset.foundationMethod ? '' : button.dataset.foundationMethod;
      rerender();
      root.querySelector(`[data-foundation-method="${ui.method}"]`)?.focus({ preventScroll: true });
    }));
    root.querySelector('[data-foundation-art-mock]')?.addEventListener('click',
      event => artMock.openStudent(event.currentTarget, 'placement'));
    const methods = root.querySelector('#foundationMethodPanel');
    if (ui.method === 'self') {
      window.MingshiV2Modules.Module2Planner.renderBaselineForm(methods, state, {
        embedded: true, selfOnly: true, subjectKeys, onClose: closeMethod, onApplied: closeMethod
      });
    } else if (ui.method === 'quiz') {
      window.MingshiV2Modules.ModuleQuickTest.render(methods, state, { embedded: true, onClose: closeMethod });
    } else if (ui.method === 'upload') {
      window.MingshiV2Modules.Module4Exam.render(methods, state, { view: 'upload', subjectKey: subjectKeys?.[0], subjectKeys });
    }
    window.MingshiV2Modules.Module1Lights.render(root.querySelector('[data-foundation-lights]'), state);
    if (options.renderExtra) options.renderExtra(root.querySelector('[data-foundation-extra]'), state);
  }

  function mountCalculator(root, state, ui, adapter) {
    const redraw = () => ui.redrawCalculator();
    ui.redrawCalculator = () => {
      if (!root.isConnected) return;
      root.innerHTML = renderCalculator(state, ui);
      bindCalculator(root, state, ui, adapter, redraw);
    };
    redraw();
  }

  function bindCalculator(root, state, ui, adapter, rerender) {
    const panel = root.querySelector('.foundation-calc');
    const form = root.querySelector('#foundationCalcForm');
    const result = root.querySelector('[data-foundation-result]');
    panel.addEventListener('toggle', () => {
      if (!panel.isConnected) return;
      ui.calculatorOpen = panel.open;
      if (panel.open && !ui.locationError) loadLocation(ui, state, rerender);
    });
    form.addEventListener('input', event => {
      const field = event.target.name;
      ui.draftDirty = true;
      const value = numeric(event.target.value);
      if (event.target.dataset.planningScore === 'true' && value !== null) event.target.value = Math.round(value);
      if (field in ui.draft) ui.draft[field] = event.target.value;
      if (field === 'localMaxScore') ui.customMax = true;
      ui.calculated = null;
      result.replaceChildren();
    });
    form.addEventListener('change', event => {
      const { name, value } = event.target;
      const draft = ui.draft;
      if (name === 'schoolRef') {
        const school = (ui.schools || []).find(item => item.name === value);
        draft.targetSchoolName = school?.name || '';
        const reference = numeric(school?.avgCombined ?? school?.avg);
        draft.targetCutoffScore = reference === null ? '' : state.stage === 'art_culture' ? reference : Math.round(reference);
        rerender();
      }
      if (['province', 'city', 'track'].includes(name)) {
        ui.customMax = false;
        ui.schools = [];
        ui.formula = null;
        loadLocation(ui, state, rerender);
      }
      if (['artExamType', 'artFormulaPreset'].includes(name)) rerender();
    });
    const calculate = async () => {
      if (ui.calculating || ui.locationLoading || [...form.querySelectorAll('input[required]')].some(input => !input.reportValidity())) return;
      const draft = ui.draft;
      const art = state.stage === 'art_culture';
      const profile = {
        ...draft,
        targetSchoolName: draft.targetSchoolName.trim(),
        localMaxScore: Number(draft.localMaxScore),
        targetCutoffScore: Number(draft.targetCutoffScore),
        artMajorScore: numeric(draft.artMajorScore),
        artMajorMax: Number(draft.artMajorMax),
        artCultureWeight: Number(draft.artCultureWeight),
        artMajorWeight: Number(draft.artMajorWeight)
      };
      if (!profile.targetSchoolName || (art && profile.artMajorScore > profile.artMajorMax)) {
        app()?.toast('请检查院校名称和专业成绩，专业分须在满分范围内。', 'warn');
        return;
      }
      ui.calculating = true;
      ui.calculated = null;
      rerender();
      try {
        const response = await api().requestJson('/api/v1/profile/calculate', {
          method: 'POST',
          body: {
            ...profile,
            stage: art ? 'senior' : state.stage,
            enrollmentCategory: 'graduation_sprint',
            sprintSubType: examType(state.stage),
            baselineScore: adapter.getBaseline(),
            studyRhythm: state.studyMode
          }
        });
        const calculation = response.artCalculation;
        const rawTarget = numeric(art ? calculation?.requiredCultureTarget : response.plan?.effectiveTargetScore);
        if (rawTarget === null) throw new Error('目标分暂不可计算。');
        const schoolFloor = art ? numeric(ui.schools?.find(school => school.name === profile.targetSchoolName)?.cultureFloor) : null;
        const calculatedScore = Math.max(rawTarget, schoolFloor || 0);
        ui.calculated = {
          targetScore: Math.round(calculatedScore),
          profile,
          calculation,
          schoolFloor,
          achievable: calculation?.achievable !== false && calculatedScore <= profile.localMaxScore
        };
      } catch (error) {
        app()?.toast(error.message || '目标分计算失败，请重试。', 'warn');
      } finally {
        ui.calculating = false;
        rerender();
      }
    };
    form.querySelector('[data-foundation-calculate]').addEventListener('click', calculate);
    form.addEventListener('keydown', event => {
      if (event.key === 'Enter' && event.target.tagName === 'INPUT') {
        event.preventDefault();
        calculate();
      }
    });
    root.querySelector('[data-foundation-apply]')?.addEventListener('click', () => {
      if (!ui.calculated?.achievable) return;
      adapter.onApply(ui.calculated.targetScore);
    });
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleSceneFoundation = { render, renderSetup, selectMethod };
})();
