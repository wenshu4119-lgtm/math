#!/usr/bin/env node
/**
 * High school math final wrap-up:
 * Upgrades ONLY the last 2 legacy math questions:
 *   - qb_00b5309d8b1f0bf9
 *   - qb_gpt_mwnibwpm_18_gdum
 * Zero batch creation, commits each immediately via /api/v1/math/commit-batch.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FULL_MANUAL_CATALOG } from '../manual-catalog.mjs';
import { retrieveTopKManualNodes } from '../question-ingestor.mjs';
import { inspectSeniorMath9DimQuality, pickRelatedSeniorMathNodes } from '../math-study-9dim.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const ORIGIN = (process.env.MRXU_ORIGIN || 'https://mrxu.uk').replace(/\/+$/, '');
const TARGET_IDS = ['qb_00b5309d8b1f0bf9', 'qb_gpt_mwnibwpm_18_gdum'];

function loadAdminCode() {
  if (process.env.MRXU_ADMIN_CODE) return String(process.env.MRXU_ADMIN_CODE).trim();
  const devVarsPath = path.join(ROOT_DIR, '.dev.vars');
  if (!fs.existsSync(devVarsPath)) return '';
  const txt = fs.readFileSync(devVarsPath, 'utf8');
  for (const line of txt.split(/\r?\n/)) {
    const m = line.match(/^\s*ADMIN_ACCESS_CODE\s*=\s*(.+?)\s*$/);
    if (m) return m[1].replace(/^["']|["']$/g, '').trim();
  }
  return '';
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function apiRequest(adminCode, apiPath, options = {}) {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs || 180000;
  const timer = setTimeout(() => controller.abort(new Error(`client_timeout_${timeoutMs}ms`)), timeoutMs);
  try {
    const res = await fetch(`${ORIGIN}${apiPath}`, {
      method: options.method || 'GET',
      headers: {
        'X-Paper-Access-Code': adminCode,
        ...(options.body ? { 'Content-Type': 'application/json' } : {})
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal
    });
    const text = await res.text();
    let data = {};
    try { data = JSON.parse(text); } catch { data = { raw: text.slice(0, 400) }; }
    return { status: res.status, ok: res.ok, data };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const adminCode = loadAdminCode();
  if (!adminCode) {
    console.error('Missing ADMIN_ACCESS_CODE');
    process.exit(1);
  }

  const allNodes = FULL_MANUAL_CATALOG?.senior?.math?.flatNodes || [];
  console.log(`Fetching inventory from ${ORIGIN}/api/v1/math/inventory ...`);
  const invRes = await apiRequest(adminCode, '/api/v1/math/inventory', { timeoutMs: 60000 });
  if (!invRes.ok || !Array.isArray(invRes.data?.items)) {
    console.error('Inventory fetch failed:', invRes.status, JSON.stringify(invRes.data).slice(0, 300));
    process.exit(1);
  }

  const targetMap = new Map();
  for (const it of invRes.data.items) {
    if (TARGET_IDS.includes(it.qId)) {
      targetMap.set(it.qId, it);
    }
  }

  const results = [];
  for (const qId of TARGET_IDS) {
    const item = targetMap.get(qId);
    if (!item) {
      console.error(`Target ${qId} not found in inventory`);
      results.push({ qId, ok: false, reason: 'not_found' });
      continue;
    }
    if (item.hasMathStudy) {
      console.log(`${qId} already has math_study_json, skipping.`);
      results.push({ qId, ok: true, skipped: true, manualNodeId: item.manualNodeId });
      continue;
    }

    const cands = retrieveTopKManualNodes('senior', 'math', {
      stem: item.stem,
      options: item.options,
      analysis: item.analysis,
      questionType: item.questionType
    }, 12);
    const currentHit = item.manualNodeId ? allNodes.find(n => n.nodeId === item.manualNodeId) : null;
    if (currentHit && !cands.some(c => c.nodeId === currentHit.nodeId)) {
      cands.unshift({ nodeId: currentHit.nodeId, chapterTitle: currentHit.chapterTitle, title: currentHit.title });
    }
    const relCands = pickRelatedSeniorMathNodes(cands[0]?.nodeId || item.manualNodeId || 'senior_math_c1_i1', 6);

    let generated = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      console.log(`[${qId}] Attempt ${attempt}/3 calling /api/v1/math/generate-9dim ...`);
      try {
        const genRes = await apiRequest(adminCode, '/api/v1/math/generate-9dim', {
          method: 'POST',
          timeoutMs: 210000,
          body: {
            mode: 'enrich_existing',
            targetNodeId: item.manualNodeId || cands[0]?.nodeId || '',
            question: item,
            candidateNodes: cands,
            relatedNodeCandidates: relCands
          }
        });
        if (genRes.ok && genRes.data?.generated && genRes.data?.mathStudy) {
          const check = inspectSeniorMath9DimQuality(genRes.data.mathStudy, { requireSvg: false });
          if (check.pass) {
            generated = genRes.data;
            break;
          }
          console.warn(`[${qId}] Local quality gate rejected (attempt ${attempt}): ${check.reasons.join('; ')}`);
        } else {
          console.warn(`[${qId}] Generate failed status=${genRes.status}: ${JSON.stringify(genRes.data).slice(0, 240)}`);
        }
      } catch (err) {
        console.warn(`[${qId}] Network error (attempt ${attempt}): ${err.message}`);
      }
      if (attempt < 3) await sleep(5000 * attempt);
    }

    if (!generated) {
      results.push({ qId, ok: false, reason: 'generate_failed_all_retries' });
      continue;
    }

    const finalNodeId = generated.verifiedNodeId || item.manualNodeId;
    const commitRes = await apiRequest(adminCode, '/api/v1/math/commit-batch', {
      method: 'POST',
      timeoutMs: 45000,
      body: {
        entries: [{
          op: 'update_existing',
          qId: item.qId,
          manualNodeId: finalNodeId,
          difficulty: generated.difficulty || item.difficulty,
          mathStudy: generated.mathStudy
        }]
      }
    });

    if (commitRes.ok && commitRes.data?.committed > 0) {
      console.log(`Committed ${qId} -> node=${finalNodeId}, model=${generated.model}, cost=$${Number(generated.estimatedCostUsd || 0).toFixed(6)}`);
      results.push({
        qId,
        ok: true,
        manualNodeId: finalNodeId,
        realigned: finalNodeId !== item.manualNodeId,
        provider: generated.provider,
        model: generated.model,
        costUsd: Number(generated.estimatedCostUsd || 0)
      });
    } else {
      console.error(`Commit failed for ${qId}:`, commitRes.status, JSON.stringify(commitRes.data).slice(0, 250));
      results.push({ qId, ok: false, reason: 'commit_failed' });
    }
  }

  console.log('=== SUMMARY ===');
  console.log(JSON.stringify(results, null, 2));
  const allOk = results.length === TARGET_IDS.length && results.every(r => r.ok);
  process.exit(allOk ? 0 : 1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
