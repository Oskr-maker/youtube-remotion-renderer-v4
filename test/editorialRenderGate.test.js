import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assessRenderShot,assessRenderManifest} from '../src/editorialRenderGate.js';
const movie={shotId:'S1_SHOT_01',stock:{available:true,accepted:true,url:'https://example.org/a.mp4'}};
const hook={shotId:'S0_SHOT_01',sceneId:'S0',locked:true,preserveExistingRenderer:true,template:'logic_hook'};
const diagram={shotId:'S2_SHOT_01',editorialVisualType:'diagram',editorialVisualBrief:{concept:'verification',semanticGroundingVerified:true},uiMotionPlan:{editorialDesign:{visualDesignReady:true}}};
test('approved clip',()=>assert.equal(assessRenderShot(movie).ok,true));
test('protected hook',()=>assert.equal(assessRenderShot(hook).kind,'protected_hook'));
test('grounded graphic',()=>assert.equal(assessRenderManifest([diagram]).ok,true));
test('mixed media and graphics',()=>assert.equal(assessRenderManifest([movie,diagram,hook]).ok,true));
test('graphics-only longer film blocked',()=>assert.equal(assessRenderManifest([diagram,diagram]).reason,'NO_MEDIA_IN_MULTISHOT'));
test('ungrounded graphic blocked',()=>assert.equal(assessRenderShot({...diagram,editorialVisualBrief:{concept:'verification'}}).ok,false));
test('missing screen demo blocked',()=>assert.equal(assessRenderShot({...diagram,editorialVisualType:'screen_demo'}).ok,false));
test('generic unspecified visual blocked',()=>assert.equal(assessRenderShot({shotId:'X'}).ok,false));
test('file URL rejected',()=>assert.equal(assessRenderShot({stock:{available:true,url:'file:///etc/secret'}}).ok,false));
test('suggested real footage does not override verified diagram',()=>assert.equal(assessRenderShot({...diagram,editorialVisualType:'real_footage'}).ok,true));

test('short approved source cannot silently loop over long shot',()=>assert.equal(assessRenderShot({...movie,durationSec:8,stock:{...movie.stock,asset:{sourceDurationSec:2}}}).reason,'SOURCE_SHORTER_THAN_SHOT'));
