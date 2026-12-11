export const CLIP_LENGTH = 8;

export const chapters = [
  { at: 0, focus: 0.25, enTitle: 'Enclosure', enCopy: 'The mini PC starts closed. Front ports stay within reach, while vents along the sides let air circulate.', title: 'Gabinete', copy: 'O mini-PC começa fechado. As portas da frente ficam à mão; as aberturas nas laterais deixam o ar circular.' },
  { at: 1.125, focus: 1.65, enTitle: 'Rear connections', enCopy: 'As the enclosure turns, the rear ports appear next to the grille. Cables that stay plugged in can run out of the back.', title: 'Conexões traseiras', copy: 'Quando o gabinete gira, aparecem as conexões traseiras, ao lado da grelha. É por ali que você passa os cabos que ficam ligados na mesa.' },
  { at: 2.083, focus: 3.30, enTitle: 'Cooling', enCopy: 'Under the lid sit the copper heat pipes and the fan. The pipes carry heat to the heatsink; the fan moves air across it.', title: 'Resfriamento', copy: 'Debaixo da tampa estão os tubos de cobre e a ventoinha. Os tubos levam o calor até o dissipador; a ventoinha faz o ar passar por ele.' },
  { at: 4.458, focus: 5.80, enTitle: 'Board and SSD', enCopy: 'The exploded view shows the board between the cooling assembly and the base. The SSD plugs directly into the board.', title: 'Placa e SSD', copy: 'Na vista explodida, a placa aparece entre o resfriamento e a base do gabinete. O SSD fica encaixado na própria placa.' }
];

export function chapterAtProgress(progress) {
  const seconds = Number.isFinite(progress) ? Math.max(0, progress) * CLIP_LENGTH : 0;
  return chapters.findLastIndex(chapter => seconds >= chapter.at);
}
