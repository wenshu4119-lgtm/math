// Anti-spoiler media filter, junk image removal, structured memory analysis,
// and formula-complexity hints for the 100-day recitation module.

export const JUNK_IMAGE_FILES = new Set([
  // Taobao / WeChat ad watermark (596x26)
  '8d4a8d133e82d2fcb65e24fabed9c0f82d75824c064f512a4396e21dc7014c94.webp',
  // Geography decorative section banners (858x159)
  '13cbf9f1597ae61a820e749255bcc73d23d04fb42346faf74e2f327606a50a20.webp',
  '17bff44b48f62c5e179b7a339919cc479ef7930cdbcef48ffbaa3c27bc8b36e8.webp',
  '39d83401cc95ee8f036223a9876a01fe65fbe512fa532fd9d50b32136cbc76fb.webp',
  '76435306aa9d1885e96aadbf97183f470d7cc960da548691512dde843fb8ac3b.webp',
  '8fdd12cfcf5289541cf6447ade482e58aaf7553cec2f60cfb63789b3aedfa7b4.webp',
  '9d0f21082c37170b35b94b11c1a9c4292daabbf0b8f175880e4681d8bc3a5a80.webp',
  'fabffb4427f4904481692a120cc57f38e5a6813904eaf04a6dbea638b6d6fc54.webp',
  // Chinese empty yellow title box (444x120)
  'c836e8a4c3f95fa2a7b09f36f72be58eb733996ece80ab2fb1e54d9a962ed2f1.webp',
  // Tiny bracket / decorative bitmap fragments (w<=25, h<=70)
  '23f3bbc107972c8af49f299a1105fec74f4b0ee8d364f42d1b5cb5ab88e8fb74.webp',
  '2f23f6efef6f1d2bedae8f093761d09b77dc35218896942aaae74d0eae5dbb12.webp',
  '69ce92acd014d3a3b2d42f4fe862615a4c9c35f0205aebf1c37558d7a1ae7c90.webp',
  '8f239bed7721815fe7da7a0ee5aa490abd82cf8a40b1cdb890a68ebdebd19a81.webp',
  '951c2a997ed27016b76e961cc615dbdc763a3ddaab4727d30ba121b465b9d749.webp',
  'c0581b8b917310ea22c9bd80568fa0180b11df68ee6335e55153489a8a56ddc1.webp',
  'd9ca19e2573806f5be6333065956c271daa165a94cf0ef6daecefcf0c950cd97.webp',
  'e6120918f431efe0e56e5de821f37edfc1b3261aecb4cfec1220efe4e3ff2567.webp'
]);

// All 89 equation_picture_fallback WebP images from parsed_output/art_100d_v2_parse_report.json.
// Never render these before submission in student test/quiz/front views.
export const EQUATION_FALLBACK_FILES = new Set([
  '02139b3fe82d9c441a3f40475a67df4074e311682325a5f63977fd945a59c292.webp',
  '024aaa604049f5f1ec02ac8334405378ceded4ee8a129b3ca6eb229234267a2b.webp',
  '1105ba028042625c8ac5d52efd99c93cfbc53fa925ed755310fd72987b62d3e1.webp',
  '111c32159e055e1a24437f1cb63f6e6382b15e3732654b2334239b1dac246449.webp',
  '1355dc2af3995b655b60d5fea94dab25903c6c538f79a9a43e84428cc1cb3d63.webp',
  '135b884a134ee78348b489b017ac78c264e94dba933a326839747100e53551c8.webp',
  '1466fdb9edcf9717be21b21fe12610e4c244d8e776a084d94413aa64c2bf9906.webp',
  '15b12d0893714845801d520746c71ce9f4c06a27e0b6e7432800168d5b717eca.webp',
  '15e085518c03dc08f814fa9727ce84a6db6eb22269522dd60c3d7bf0e63d42c5.webp',
  '17ea000c2ec209a1670dbef5b3af4580ae3f491acd9d2e41868dea780468b41b.webp',
  '188e31a3ee68b14d8fbcb6d08e0fe8e232f080dece5aaef0fd4aa6caa54445f3.webp',
  '264f66c719b737113f2db6767a6843433e51143d31d8883ef0f08af44d05cb19.webp',
  '26cce30349f73ff2b1cc4f44c298c0cbbc8b48478a246cef8c4b392593991df8.webp',
  '28220c136e2822097af89e41b856f2b9e947c3229f5e830d079f335a3fbbe12e.webp',
  '2af49ad7c24ba60bd4c3443b7ed9a41fac419b92ed586eeafa45f1c725dbd3a9.webp',
  '2be19a7c492915aab61886d5a5986350984bfda8892619dd42cea9a174465e2a.webp',
  '2d3df059ed8afb12c4ec3cc61b78badd2f209c69fd820a0fa33ed3e36e90d493.webp',
  '2d6af670d3308672217eb014e416402b73667a5010c09418ca3eccb0084ab703.webp',
  '3151d08b0bc7d5ae31f5921e18e985230c6274de1f60b3b1470cd46a0112cdd9.webp',
  '35aa4f13a4ccae27762655af0c5cd1e79cee39c5d9420baef3a6e56ea764b12e.webp',
  '365001ba4156de111e132880db398140b2b0badf37a5a6d79c0f380e9682d20f.webp',
  '392964565aedc091f5defea5c5308fed97f930f82ea7fb8d8501ab8384364252.webp',
  '3ba5456243ec68f029883558e44656f59cdd1ef80287299d740f6351771290cc.webp',
  '3cb46c928bdf0d94f8fbb000c371d047c34d196a03edeba99e8bd0a8039588a4.webp',
  '46a6205aa7c30f03f12869144058b7dce1482153e32208d9d205a042ce027f5d.webp',
  '4758de97f52cec6d5be8977159c152a90d6be9d594c27ac8f2e09b7adafcd6d8.webp',
  '4d18b4e9cc59835f6733579209081bc9897941b617e165007190e984c9164e80.webp',
  '4fda2b60a1248471c438a9934524d8ea35bda04fada89c388846118722e3cb3c.webp',
  '53366920e2833f7f4d6979e445ed48e78476cd3f7bb0c1859744d28f60761cb2.webp',
  '565a3dd552f7c2dfbafe2a83a6e1143855568f7f9d177b689b3b17dde84c4668.webp',
  '56c4c864142d02ebdbfc9ae6390af01c7accdc21076b24920bc8d2b67691da1c.webp',
  '56ed478523a66ec359d546d74d6604acb1996c0f3e14b182e2c438e6d8238223.webp',
  '58073957fcfc7e1076b981aff08657ab842d6fd46c9ee3c5ff0d5e80e08b9dba.webp',
  '58f04938d3a8abfa7a839a8bf4230f55b96df718637dd4694a158bfb85bf5e11.webp',
  '5bbf82cb7333e4fe8702a5e86e9b14ad105abf9afc3029a8d405cfa77d64542e.webp',
  '5be094101ad0be4c0bce2b8cc77cf0bdc95a51af9aac0e9b05d85723c74374ba.webp',
  '5f86f6bccea4856f928e36bfc4dcde15359216529702fafea7cc2e058da4a0b5.webp',
  '649b5122778d2ac79d9d41215d38389f5fb2d46d065c8865b4b34ba833c5ca4b.webp',
  '69e42288121f3001064579afdb15cfd8abc65a8f9edea3cb8f1e1ed63b0f6c16.webp',
  '7581ffe97f9a9cd62e167e17a72d765dfd20be03e2bd3cada84623bf599cc54a.webp',
  '7851b64e13952e5810460235c91e27853f614a122982a83501751fbf63bff7b1.webp',
  '792bf6d77a7b6ae631682461c460e720921779a0a8d71dd3937e6ff447c8ca6c.webp',
  '7966b68d3a2e57c26ed082fb0c02b6c6aa8e3da3e53a07ba2dbd02b337e2bb10.webp',
  '7b6fb8fe8263eac6beef69172c48d4b2cf607b1697f7bb98681078d6c72622a2.webp',
  '7e5693252edbbfb9aaa0e8769fd1d1ac3fa583b58d5a451ef5b350d23c139c71.webp',
  '89c785e1f6bc900e4c0c7054ff446aee425d55dc43e0ec553e3449728e20b3ea.webp',
  '8a67ee45e900b623e16558dce8ec99e69d5a01b5022553f7e1e9b503daa7308f.webp',
  '8e00daa99c469031876608871260ccf323ca2ab9072c7b1b46572ba05ff7d80e.webp',
  '8e25fb3a14fe3ac9530ebe8a69de09c59e45efa226da95e4c2136d2861e883fc.webp',
  '8f1c46b06b9f4bcecb833189f61a55bf6136723dfe8b95cf174b9b41eec3366b.webp',
  '99b16aaf71f6e2c851ae343d17d39b471e4412b672b9f9e845a89979a6c6c6ba.webp',
  '9c25d46eba3c8b899f1ea58ea77d6bba8311be8dd02b9562a753cde9eaf79ef0.webp',
  '9dea931b61d46e08261e92ef138e0ee27e755f648f97ce85f58b696ff30c684b.webp',
  'a0d26ed167fabd1aa261b8d56ba9da7d7597794c24f0fc63b8b47b8b2d0391ab.webp',
  'a4f26a17d1fdaa52c865275c5dd178a653c67ec7c672a6ec237cfab37a675765.webp',
  'adcee05b97076c4ec6016b2909c7d8f9873a94c1cfa3b32b256eeedc0c286199.webp',
  'ae6261035352db96623bf3fd9a0b9a718a7c3653896133b863d27f5e9510ceb3.webp',
  'b2410daa2dc04d6b492ac243cc7b062908d400cf85f81fe6bd24c724bd7877bc.webp',
  'b5d4b65fa4c37074dbbf7ebc6e41a2701e8187414218c6dc1a1365d714cc8106.webp',
  'b7560da354d91f843f1a61495cb33a861ead91a76d1d21696476d02be77b60c1.webp',
  'ba0b66e1936c637ac0b34b2c922cab0f76f692b88454b9f3e33b12043f515089.webp',
  'bce97971561209373334ec4efe5493de4a9dcc4dc8f875e712583de2eeec152d.webp',
  'bde4382f5f6b1d312143daa6ebd3073c9328174ba8dae86b438921d48d25836b.webp',
  'c2edfd295157f6f201975a4223f431429cbf25da29137980deb994e7a0d34173.webp',
  'c54c68543af4d56b99aa2b9a2c6ab028a3d5a32d4d179622c6e23b0e3b94c05e.webp',
  'c59b54583c292b311c61fad4f1e8667238abf6f912ff0edf331dafa5e43a2dba.webp',
  'c5ada79f1e34aa7468f6166f1c2816dd8a6abff9037e6504781f1bae41fd9e5c.webp',
  'cb4cb01d8a5d1b786009ba75a780000d46dfb7be01ba24ec4f6573fb51cf7098.webp',
  'cc68b83ef4d22c9a71646a715cd1eb45663ec98fa5d674a6c8003137793ca94d.webp',
  'ccad81f4acd33e0e87d6bd92d1c7c27454debe4308b856468415ccf818497549.webp',
  'cd15fbbc85a54c5b65604c1439f05cf9cc228d8dcf553a46cfc1071741461972.webp',
  'cd67912627f1749bc59dfa11e482716fd51fc6c0a2a02017e502f5510f1c24d3.webp',
  'd852f9ad6d453ad05a9e2445751206605a08e179ef0d398663135f5d9b09a82c.webp',
  'd97ef2f64aeda2a8a4e4a02bd5b20d295e54abc64610d39984a324031986e8b4.webp',
  'dc867f9030c42379d0389f67a28dad59f46d5515940791802e06e539b11200f1.webp',
  'df9f30a1199580eee23235bf71c631c56267916c492d4f3f17c55b4ac8f5b11d.webp',
  'dfd9f8230e6d3a17773416944810f9fab199c352aa0fa505c9cbff70e1fe090d.webp',
  'e35e9edf367b6fe2c2a1f0ac7d2c659ec52c7722a1d4b24c35d230ce6603acb9.webp',
  'e6fe06279d1ecac3fdd31c6a058d85723fd00b2e0293ef2a8940db6fa2f90e50.webp',
  'ea8f1166cbb036d4d21feeec9c29e067f707ac02a5a72898f6ec33447af81119.webp',
  'f04b0cc6503d94c445bc4fdc05e7b5808d83eaffc6c71897e4e7886df25364bf.webp',
  'f2730bb70bfd25d50e2c07faa94840f3d1673cbd0098a44919ac3d82b674446d.webp',
  'f31e0dcef9feaafb880f27040be595a0ef71a2700b2c425c97c0b85e3e59697c.webp',
  'f426bbf916bbfb3918ac2cd201b6d94f4e90e2257fff3cc5ede7ccaf445cfa6d.webp',
  'f5dbf43fda0d9805de2b342d97066409217de38c71ffc21580d65095095a7b72.webp',
  'f7981350aa2b39e3e835b9359869df879ac8d3c9cd3b422a23cc1ffa978ae8f9.webp',
  'f8d5d560e90b3dbc5cbee59e429177c5be89a8b0356c2541cc600014d8fbbecb.webp',
  'f92954d8b9904c08efaee41be5afe11db565e47542b8204694ebbe41344cfb77.webp',
  'fd07a84092b29c37855d7209552c21d2b956f93a3e6ba24c18066df0ad56113f.webp'
]);

function filenameOf(url) {
  const value = String(url ?? '');
  const clean = value.split(/[?#]/, 1)[0];
  return clean.slice(clean.lastIndexOf('/') + 1);
}

/**
 * Remove junk banners/watermarks/fragments from all views and remove
 * equation_picture_fallback answer images from student (non-recite) views.
 * Re-indexes remaining {{image:N}} tokens in content consistently.
 */
export function sanitizeRecitationMedia(content, images, { stage = 'test' } = {}) {
  const sourceImages = Array.isArray(images) ? images : [];
  const blockFallback = stage !== 'recite';
  const indexMap = new Map();
  const kept = [];
  for (let i = 0; i < sourceImages.length; i++) {
    const url = sourceImages[i];
    const file = filenameOf(url);
    if (!url || JUNK_IMAGE_FILES.has(file) || (blockFallback && EQUATION_FALLBACK_FILES.has(file))) {
      indexMap.set(i + 1, null);
      continue;
    }
    kept.push(url);
    indexMap.set(i + 1, kept.length);
  }
  const text = String(content ?? '').replace(/\{\{image:(\d+)\}\}/gu, (_, rawIndex) => {
    const next = indexMap.get(Number(rawIndex));
    return next ? `{{image:${next}}}` : '';
  });
  return { content: text, images: kept, removedCount: sourceImages.length - kept.length };
}

/**
 * Produce a concise, structured memory/correction analysis for a recitation card
 * so submitted results never leave the explanation empty.
 */
export function buildRecitationAnalysis(row, teacherContent, parts = []) {
  if (typeof row?.analysis === 'string' && row.analysis.trim()) return row.analysis.trim();
  const scope = [row?.volume, row?.chapter].filter(Boolean).join(' · ') || '核心知识点';
  const expected = (Array.isArray(parts) ? parts : [])
    .map((part, idx) => {
      const value = String(part?.expected ?? '').replace(/\{\{image:\d+\}\}/gu, '').trim();
      if (!value) return '';
      return parts.length > 1 ? `第${idx + 1}空：${value}` : value;
    })
    .filter(Boolean);
  const summary = expected.length
    ? `【背诵核对要点】本卡对应「${scope}」，需准确掌握 ${expected.join('；')}。`
    : `【背诵核对要点】本卡对应「${scope}」，请对照下方原书完整内容与配图逐条核对。`;
  const hasFormula = /\$|\\(?:frac|sin|cos|tan|sqrt|alpha|beta|pi|theta)/u.test(String(teacherContent ?? ''));
  const tip = hasFormula
    ? '【易错提醒】留意正负号、角/变量记号与定义域限制，默写后务必逐项核对符号。'
    : '【记忆建议】结合前后语境记忆关键实词与固定表述，遮住答案再口述一遍巩固。';
  return `${summary}\n${tip}`;
}

/**
 * Flag math/science cards that contain complex formulas (fractions, matrices,
 * trig/log functions, multi-line formulas, or >=3 formula blanks) so the quiz
 * UI can surface a gentle handwriting-first recommendation.
 */
export function isComplexFormulaCard(item) {
  const subject = String(item?.subject_key ?? item?.subjectKey ?? '');
  if (!/^(?:math|mathematics|phys|physics|chem|chemistry|bio|biology|数学|物理|化学|生物)$/iu.test(subject)) return false;
  const content = String(item?.content ?? item?.student_test_content ?? '');
  if (/\\(?:frac|dfrac|tfrac|begin\{matrix\}|begin\{gathered\}|sin|cos|tan|cot|log|ln|sqrt)/u.test(content)) return true;
  const blankCount = Number(item?.blankCount ?? item?.blank_count ?? (content.match(/\{\{blank\}\}/g) || []).length);
  return blankCount >= 3 && content.includes('$');
}
