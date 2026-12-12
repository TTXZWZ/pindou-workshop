// Original 40 × 40 pixel illustration. Each run names a fill and its last column.
function sampleCat(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=40;
  const ctx=canvas.getContext('2d');
  const colors={k:'#462f36',o:'#ffab50',r:'#de6b34',p:'#ff9492',w:'#fff4da',b:'#efd2ac',
    h:'#ffffff',g:'#30b9a0',a:'#147c77',y:'#ffca30',l:'#86e2b3'};
  function row(y,x,runs){
    for(const [,key,last] of runs.matchAll(/([a-z])(\d+)/g)){
      ctx.fillStyle=colors[key];
      ctx.fillRect(x,y,+last-x+1,1);
      x=+last+1;
    }
  }
  // Upright striped tail behind the body.
  row(20,32,'k35');
  row(21,31,'k31w35k36');
  row(22,30,'k30w36k37');
  row(23,30,'k30b31w36k37');
  row(24,30,'k30o32w34b36k37');
  row(25,30,'k30o35r36k37');
  row(26,31,'k31r34o36k37');
  row(27,31,'k31r35o36k37');
  row(28,31,'k31o36k37');
  row(29,31,'k31o35r36k37');
  row(30,30,'k30o32r35k36');
  row(31,29,'k29r35k36');
  row(32,28,'k28r32o34k35');
  row(33,27,'k27o33k34');
  row(34,27,'k27o31k33');
  row(35,26,'k31');
  // Paws, belly, scarf.
  row(25,9,'k26');
  row(26,8,'k8o25r26k27');
  row(27,8,'k8o15w21o26k27');
  row(28,7,'k7r12o14w22o27k28');
  row(29,7,'k7r11o13w22o27k28');
  row(30,7,'k7o12k13o15w20o22k23o25r27k28');
  row(31,7,'k7o12k13o15w20o22k23o27k28');
  row(32,7,'k7o12k13o15w17k18w20o22k23o27k28');
  row(33,7,'k7o9w12k13w17k18w22k23w26o27k28');
  row(34,6,'k6w12k13w17k18w22k23w28k29');
  row(35,6,'k6b7w8b9w12k13b14w17k18b19w22k23w25b26w27b28k29');
  row(36,7,'k28');
  row(22,8,'k27');
  row(23,8,'k8g11l13g24a26k27');
  row(24,9,'k9g14l19g25k26');
  row(25,9,'k9a14g22a24k25');
  row(26,10,'k13a22k24');
  row(27,11,'k22');
  row(25,10,'k10g13k14');
  row(26,9,'k9g11l12g13k14');
  row(27,9,'k9g10l11g13k14');
  row(28,9,'k9a10g12k13');
  row(29,9,'k9g12k13');
  row(30,10,'k12');
  // Head.
  row(3,7,'k9'); row(3,26,'k28');
  row(4,6,'k6o9k11'); row(4,24,'k25o28k29');
  row(5,6,'k6o11k12'); row(5,23,'k23o28k29');
  row(6,5,'k5o7p9o12k22o25p27o29k30');
  row(7,5,'k5o6p10o14r15o17r18o20r21o24p28o29k30');
  row(8,5,'k5o6p11o14r15o17r18o20r21o23p28o29k30');
  row(9,5,'k5o6p10o14r15o17r18o20r21o24p28o29k30');
  row(10,5,'k5o6p9o16r18o25p28o29k30');
  row(11,5,'k5o16w18o29k30');
  row(12,4,'k4o15w19o30k31');
  row(13,4,'k4r7o14w20o27r30k31');
  row(14,3,'k3r6o10k12o14w20o22k24o28r31k32');
  row(15,3,'k3o9k10h11k12o13w21o22k23h24k25o31k32');
  row(16,3,'k3o9k12w22k25o31k32');
  row(17,3,'k3o9k12w16k18w22k25o31k32');
  row(18,3,'k3o6p9w16k17w25p28o31k32');
  row(19,4,'k4o6p9w13k14w16k17w19k20w25p28o30k31');
  row(20,4,'k4o7w14k16w17k19w27o30k31');
  row(21,5,'k5o7w27o29k30');
  row(22,6,'k7b9w25b27k29');
  row(23,8,'k10b24k27');
  row(24,11,'k24');
  for(const [x,y] of [[34,9],[3,27]]){
    row(y-2,x,'y'+x);row(y-1,x,'y'+x);row(y,x-2,'y'+(x+2));
    row(y+1,x,'y'+x);row(y+2,x,'y'+x);
  }
  return canvas;
}
