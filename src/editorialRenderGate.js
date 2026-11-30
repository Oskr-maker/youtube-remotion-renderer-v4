/**
 * TEST renderer: renderability is not editorial publication approval.
 * Align accepted graphic types with V8ShotRenderer's semantic dispatch.
 */
const obj = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const http = value => typeof value === 'string' && /^https?:\/\/[^\s]+$/i.test(value);
const CONCEPTS = new Set([
  'workflow','prompt','proposal','sample_feedback','demonstrated_skill',
  'comparison','weekly_plan','verification','privacy','effort_cost'
]);
const DIAGRAM_TYPES = new Set([
  'verification_steps','privacy_flow','prompt_structure','active_learning',
  'service_deliverable','workflow_flow','side_by_side','weekly_plan',
  'cost_decision','cause_effect','human_ai_workflow','reasoning_flow',
  'calendar_logic','document_draft_review','step_flow'
]);
export function assessRenderShot(shot) {
  const s = obj(shot);
  const candidates = [s.stock,s.uiMotionPlan?.stock,s.visual?.stock,s.visualAsset,
    s.acceptedStockAsset?.render,s.visual?.visualAsset];
  for (const candidate of candidates) {
    const item = obj(candidate);
    const url = item.url || item.src;
    if (http(url) && (item.available === true || item.accepted === true ||
      (item.role === 'primary' && item.method === 'external_video'))) {
      const measured=Number(s.filmFirstAsset?.fileDurationSec ??
        item.asset?.sourceDurationSec ?? item.fileDurationSec);
      const requested=Number(s.durationSec ?? (Number(s.durationFrames)/Number(s.fps)));
      if(Number.isFinite(measured) && measured > 0 &&
        Number.isFinite(requested) && requested > measured + 0.12) {
        return {ok:false,kind:'short_media',shotId:s.shotId||null,
          reason:'SOURCE_SHORTER_THAN_SHOT'};
      }
      return {ok:true,kind:'approved_media',shotId:s.shotId||null};
    }
  }
  const asset = obj(s.visualAsset);
  const protectedHook = s.sceneId === 'S0' &&
    (s.locked === true || asset.locked === true) &&
    s.preserveExistingRenderer === true &&
    [s.template,asset.template,s.uiMotionPlan?.template].includes('logic_hook');
  if (protectedHook) return {ok:true,kind:'protected_hook',shotId:s.shotId||null};
  const brief = obj(s.editorialVisualBrief);
  const plan = obj(s.uiMotionPlan);
  const ready = plan.editorialDesign?.visualDesignReady === true ||
    s.semanticPlan?.editorialDesign?.visualDesignReady === true ||
    s.editorialTreatment === 'contextual_cut_v12';
  const grounded = brief.semanticGroundingVerified === true;
  const supported = CONCEPTS.has(brief.concept) || DIAGRAM_TYPES.has(brief.diagramType);
  const type = s.editorialVisualType || '';
  // V3 infers real_footage as a suggestion; do not override a verified diagram.
  const demandsFootage = type === 'screen_demo' || type === 'ai_recreation' || type === 'photo';
  if (demandsFootage) return {ok:false,kind:'missing_media',shotId:s.shotId||null,reason:'SHOT_REQUIRES_APPROVED_MEDIA'};
  // V11Diagram allows grounded recognized diagram types without ready flag.
  const rendererSupports = grounded &&
    ((ready && CONCEPTS.has(brief.concept)) || DIAGRAM_TYPES.has(brief.diagramType));
  if (rendererSupports && supported) {
    return {ok:true,kind:'grounded_editorial_graphic',shotId:s.shotId||null};
  }
  return {ok:false,kind:'unverified_graphic',shotId:s.shotId||null,
    reason:!grounded?'SEMANTIC_GROUNDING_UNVERIFIED':!supported?'NO_SPECIFIC_EDITORIAL_RENDERER':'EDITORIAL_DESIGN_NOT_READY'};
}
export function assessRenderManifest(shots) {
  if (!Array.isArray(shots) || !shots.length) return {ok:false,reason:'EMPTY_TIMELINE',shots:[],mediaCount:0,graphicCount:0};
  const details = shots.map(assessRenderShot);
  const blocked = details.filter(x=>!x.ok);
  const mediaCount = details.filter(x=>x.kind==='approved_media').length;
  const graphicCount = details.filter(x=>x.kind==='grounded_editorial_graphic').length;
  const noMediaInMultiShot = shots.length > 1 && mediaCount === 0;
  return {ok:blocked.length===0 && !noMediaInMultiShot,
    reason:blocked.length?'UNRENDERABLE_SHOTS':noMediaInMultiShot?'NO_MEDIA_IN_MULTISHOT':'OK',
    shots:details,blocked,mediaCount,graphicCount};
}
