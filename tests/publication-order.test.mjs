import test from 'node:test';
import assert from 'node:assert/strict';
import { newestFirst, editorialTopicOrder } from '../lib/publication-order.mjs';
test('new layers precede undated layers, stable ties',()=>assert.deepEqual(newestFirst([{id:'old'},{id:'a',createdAt:'2026-11-30'},{id:'b',createdAt:'2026-11-30'}]).map(x=>x.id),['a','b','old']));
test('creation date takes precedence over historical event date and live updates do not promote',()=>assert.deepEqual(newestFirst([{id:'old',date:'2020-01-01',updatedAt:'2027-01-01'},{id:'new',createdAt:'2026-11-30',date:'1900-01-01'}]).map(x=>x.id),['new','old']));
test('editorial content precedes source-watch signals, explicit ordering preserved',()=>{const items=[{id:'feed',onlineLayerSignal:true},{id:'older',date:'2026-01-01'},{id:'newer',date:'2026-11-30'}];assert.deepEqual(editorialTopicOrder(items,{id:'good-initiatives-eu'}).map(x=>x.id),['newer','older','feed']);assert.deepEqual(editorialTopicOrder(items,{id:'carbon-history',chronologySort:'asc'}),items);assert.deepEqual(editorialTopicOrder(items,{id:'limit-weekly',topicOrderField:'limitTopicOrder'}),items);});
