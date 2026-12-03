# Third-Party Open-Source Licenses & Notices (THIRD-PARTY-LICENSES)

> Scope Notice: This document records license texts, copyright statements, and attribution notices for third-party open-source components and isolated reference code examined alongside `platform-ui` and `junior-learning-platform`. **This file does NOT declare the entire learning platform project to be licensed under any single open-source license.** Original platform source code, `WYJ0904/thewyj.uk` design references, and `wenshu4119-lgtm/math` legacy assets remain subject to separate ownership and written confirmation by their respective rights holders.

---

## 1. Summary Inventory & Runtime Separation

1. **Frontend Archive Vendor (`platform-ui/vendor/chart.min.js`)**
   - `Chart.js v4.4.1` — MIT License — Copyright `(c) 2023 Chart.js Contributors` (used only by `prototype-archive/` and legacy `cloudflare-deploy/chart.min.js`; not loaded by live `platform-ui/index.html`).
   - `@kurkle/color v0.3.2` — MIT License — Copyright `(c) 2023 Jukka Kurkela` (bundled inside `chart.min.js`).
2. **Optional Local OCR Engine (`junior-learning-platform`, `--ocr` mode only)**
   - `Tesseract.js v7.0.0` & `tesseract.js-core v7.0.0` — Apache License 2.0 (`https://github.com/naptha/tesseract.js`).
   - `tessdata_fast` (`eng.traineddata`, `chi_sim.traineddata`) pinned at commit `87416418657359cb625c412a48b6e1d6d41c29bd` — Apache License 2.0 (`https://github.com/tesseract-ocr/tessdata_fast`). Not bundled inside `public/`.
3. **Isolated Reference Code — NOT Integrated into Runtime (`HKUDS/DeepTutor`)**
   - Pinned Commit: `60fb3bdfddb30b7740c7ce3bd9b28d908f2af6db` (`v1.7.2`, `https://github.com/HKUDS/DeepTutor`).
   - License: Apache License 2.0 — `Copyright 2025 Data Intelligence Lab, The University of Hong Kong`.
   - Local status: Stored only in git-ignored `.local/references/deeptutor/` and executed solely by offline/loopback probe scripts (`scripts/experiments/deeptutor-module-probe.py` and `rag-local-evaluation.py`). Not copied into `src/`, `public/`, or `platform-ui/`.
   - Pinned modules verified by SHA-256:
     - `deeptutor/knowledge/naming.py` (`b842d1cebf81005fd71fcac9c6d9854bf6947c63e5743344fe7cf7cf26b2f210`)
     - `deeptutor/knowledge/staging.py` (`636b6337fddfb110f43d8071bd77cc187020a20b8bac73b2a3b1b95f19bb112a`)
     - `deeptutor/learning/grading.py` (`3c194f163d4cbc20e5b28416213bf03e8f2d4173f3f141c9519a47c5b02f9c4f`)
     - `deeptutor/learning/mastery.py` (`17153f694eaedb2293c428bbd22899f9af56b3c9d5f79226a425288325530d3a`)
     - `deeptutor/services/rag/pipelines/llamaindex/exercise_lookup.py` (canonical SHA-256 `4f26db5d0792fed45edd0b468edc1764bb8d2195a225d2b791d431cdd95ad5a2`)
     - `deeptutor/services/rag/pipelines/llamaindex/errors.py` (canonical SHA-256 `838453112922d9598554b4784b4dd92b9ce0332aa17bcac0d4c79ff47e6ff77a`)
     - `deeptutor/services/parsing/cache.py` (canonical SHA-256 `c1724bbe027a2c68f38c350fb11fc33df2088990c06ed3c5bb22bbb687a53c93`)
     - `deeptutor/services/file_io.py` (canonical SHA-256 `942e4ed3197ccc1e3417f72befcc6236a15eb049304f44b17a9fa4a59adad21f`)
   - Upstream `THIRD_PARTY_NOTICES.md` items in DeepTutor (for reference; **none of these three are used or bundled in the learning platform**):
     - `SuperJJ007/CSSwitch` (commit `4e0af6ba7909dca22f1257b168172ecbe4af4836`) — MIT License — `Copyright (c) 2026 shanjunjie`
     - `NousResearch/hermes-agent` (commit `7d6db4efb885856078e4d19f804035226df81e0d`) — MIT License — `Copyright (c) 2025 Nous Research`
     - `Jakubantalik/Libraries` `packages/thinking-orbs` (commit `3862ffa345217443b63696a8c331a0664eea4b04`) — MIT License — `Copyright (c) 2026 Jakub Antalik`
   - **Dependency Alert (`PyMuPDF`)**: DeepTutor's `requirements/modules/parsing.txt` lists `PyMuPDF>=1.26.0`, which is dual-licensed under **AGPL-3.0** and commercial terms (`https://pymupdf.readthedocs.io/en/latest/about.html#license-and-copyright`). `PyMuPDF` is **NOT installed or used** in this project. Do not bundle or deploy DeepTutor's parsing module without explicit AGPL compliance or parser replacement.
4. **Isolated Draft Question Bank (`platform-ui/question-bank/draft-question-bank*.json` & `quarantined-questions.json`)**
   - 795 original deliverable draft questions across 265 topics authored by Antigravity in 5 volumes (Vol 1: `270/90`, `1.5.1-draft`; Vol 2: `54/18`, `1.6.1-draft-vol2`; Vol 3: `150/50`, `2.0.0-draft-vol3`; Vol 4: `207/69`, `2.1.0-draft-vol4`; Vol 5 Zhongkao Review: `114/38`, `2.2.0-draft-vol5-zhongkao`), plus 5 isolated held-back items in `quarantined-questions.json` (`1.0.0-quarantine`, `doNotImport: true`). All deliverable items carry `license: "CC0-1.0"`, `reviewStatus: "pending_human"`, `teacherReviewStatus: "unreviewed"`, and `isolationStatus: "isolated_draft_only"`.
5. **Development & Verification Toolchain (Non-Runtime)**
   - `Wrangler 4.160.1` (`MIT OR Apache-2.0`; `miniflare` MIT, `workerd` Apache-2.0)
   - `Node.js >=24.0.0` (MIT License) & `SQLite / FTS5` (Public Domain)
   - `Playwright 1.62.1` (Apache-2.0), `pdfplumber 0.11.9` (MIT), `pypdf 6.21.4` (BSD-3-Clause)
6. **Components Present ONLY Inside Isolated `thewyj.uk` Reference Cache (Unused)**
   - `qrcode-generator 2.0.4` (`MIT`, Kazuhiko Arase) and `OpenCC 1.4.1` dictionaries (`Apache-2.0`) exist solely inside `.local/references/thewyj/` and are not loaded or bundled by `platform-ui` or `junior-learning-platform`.

---

## 2. Preserved MIT License Notices (Chart.js & @kurkle/color)

```text
Chart.js v4.4.1
https://www.chartjs.org
(c) 2023 Chart.js Contributors
Released under the MIT License

@kurkle/color v0.3.2
https://github.com/kurkle/color#readme
(c) 2023 Jukka Kurkela
Released under the MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 3. Apache License, Version 2.0 (Preserved Full Text for DeepTutor / Tesseract.js)

```text
                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to the Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent
      to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by the Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding any notices that do not
          pertain to any part of the Derivative Works, in at least one
          of the following places: within a NOTICE text file distributed
          as part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and
          do not modify the License. You may add Your own attribution
          notices within Derivative Works that You distribute, alongside
          or as an addendum to the NOTICE text from the Work, provided
          that such additional attribution notices cannot be construed
          as modifying the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions
      for use, reproduction, or distribution of Your modifications, or
      for any such Derivative Works as a whole, provided Your use,
      reproduction, and distribution of the Work otherwise complies with
      the conditions stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Additional Liability. While redistributing
      the Work or Derivative Works thereof, You may choose to offer,
      and charge a fee for, acceptance of support, warranty, indemnity,
      or other liability obligations and/or rights consistent with this
      License. However, in accepting such obligations, You may act only
      on Your own behalf and on Your sole responsibility, not on behalf
      of any other Contributor, and only if You agree to indemnify,
      defend, and hold each Contributor harmless for any liability
      incurred by, or claims asserted against, such Contributor by reason
      of your accepting any such warranty or additional liability.

   END OF TERMS AND CONDITIONS

   Copyright 2025 Data Intelligence Lab, The University of Hong Kong

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
```
