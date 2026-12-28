import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gallery } from '../scripts/gallery.mjs';

test('Las rondas reservadas no generan enlaces ni imágenes vacías', () => {
  const output = gallery('# Archivo\r\n001 =\r\n002 =\r\n');
  assert.doesNotMatch(output, /https:|!\[/);
  assert.match(output, /Próximamente/);
});

test('Una URL por ronda genera miniaturas enlazadas en orden descendente', () => {
  const source = [
    '001 = https://www.youtube.com/watch?v=aaaaaaaaaaa&t=42',
    '002 =',
    '003 = https://youtu.be/bbb_BBB-123?si=tracking',
    'https://youtube.com/live/ccccccccccc?feature=share'
  ].join('\n');
  const output = gallery(source);
  assert.match(output, /\| Ronda 004 \| Ronda 003 \|/);
  assert.ok(output.indexOf('Ronda 003') < output.indexOf('Ronda 001'));
  assert.doesNotMatch(output, /Ronda 002|tracking|feature=|&t=/);
  for (const id of ['aaaaaaaaaaa','bbb_BBB-123','ccccccccccc']) {
    assert.ok(output.includes(`https://i.ytimg.com/vi/${id}/mqdefault.jpg)](https://www.youtube.com/watch?v=${id})`));
  }
});

test('La galería admite Shorts y rechaza dominios ajenos, IDs inválidos y rondas duplicadas', () => {
  assert.match(gallery('https://youtube.com/shorts/aaaaaaaaaaa'), /Ronda 001/);
  for (const bad of ['https://youtube.com.example/watch?v=aaaaaaaaaaa','https://youtu.be/abc','1 =\n001 =','0 =','texto']) {
    assert.throws(() => gallery(bad), /videos.txt/);
  }
});
