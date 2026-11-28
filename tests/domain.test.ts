import test from 'node:test';
import assert from 'node:assert/strict';
import {materials,chapterAt,findMaterial} from '../src/lib/catalog.ts';
import {defaultProfile,profileSchema} from '../src/lib/profile-schema.ts';
test('教材与题集分开登记，页码可追溯',()=>{assert.equal(materials.length,2);assert.equal(materials[0].pages,270);assert.equal(materials[1].pages,96);assert.equal(materials[1].kind,'练习资料');assert.equal(chapterAt(materials[0],110)?.id,'exp-log');assert.equal(chapterAt(materials[0],109)?.id,'functions');assert.equal(findMaterial('../secret'),undefined);});
test('未知进度不伪造掌握，昵称和时长必须有效',()=>{assert.equal(defaultProfile.current_unit,'未设置');assert.equal(profileSchema.safeParse(defaultProfile).success,false);assert.equal(profileSchema.safeParse({...defaultProfile,nickname:'小曾'}).success,true);for(const daily_minutes of [0,181,NaN,2.5])assert.equal(profileSchema.safeParse({...defaultProfile,nickname:'小曾',daily_minutes}).success,false);});
test('拒绝伪造教材、章节和选科',()=>{for(const data of [{textbook:'未知教材'},{current_unit:'admin'},{subjects:['管理员']}])assert.equal(profileSchema.safeParse({...defaultProfile,nickname:'小曾',...data}).success,false);});
