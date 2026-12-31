import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial, SRGBColorSpace } from "three";

// Fit the wrap in the model's bind space, then express it in head coordinates.
export function tengkolok(man, panels) {
  const skin = man.meshes.find(m => m.name.startsWith("skin"));
  const { skeleton, bindMatrix } = skin, head = man.bone.head;
  const skull = skin.geometry.attributes.position;
  let top = -Infinity;
  for (let i = 0; i < skull.count; i++) top = Math.max(top, skull.getY(i));
  const small = !panels.length, radius = small ? .079 : .098;
  const vertices = [], shades = [];
  const face = (a,b,c,k) => {
    vertices.push(...a,...b,...c);
    for (let i = 0; i < 9; i++) shades.push(k);
  };
  // Overlapping diagonal folds, narrowing to a closed crown.
  const rings = [[.76,-.062],[1,-.066],[1.04,-.046],[1,-.042],[1.045,-.018],[.98,-.015],[.94,.006],[.65,.026],[0,.041]];
  function point(i, j) {
    const a = Math.PI * i / 16, [r,y] = rings[j];
    return [radius*r*Math.sin(a), y + .013*r*Math.sin(a + (j-1)*.45), radius*1.21*r*Math.cos(a)];
  }
  for (let j=0;j<rings.length-1;j++) for (let i=0;i<32;i++) {
    const a=point(i,j), b=point(i+1,j), c=point(i+1,j+1), d=point(i,j+1);
    const shade = j===2 || j===4 ? .48 : 1;
    face(a,b,c,shade);
    if (j<rings.length-2) face(a,c,d,shade);
  }
  const left=[-.083,-.035,.058], fold=[.058,.042,.112], tip=[.156,.119,.024];
  const right=[.092,-.029,.052], back=[.026,.016,-.034];
  face(left,fold,tip,1.25);
  face(fold,right,tip,.67);
  face(left,right,fold,.9);
  face(left,tip,back,.76);
  face(back,tip,right,1.06);
  const g = new BufferGeometry();
  g.setAttribute("position",new Float32BufferAttribute(vertices,3));
  g.setAttribute("color",new Float32BufferAttribute(shades,3));
  g.computeVertexNormals();
  g.translate(0,top+.017,small ? .068 : .05);
  g.applyMatrix4(bindMatrix).applyMatrix4(skeleton.boneInverses[skeleton.bones.indexOf(head)]);
  const hat = new Mesh(g,new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.9}));
  hat.name = "tengkolok";
  hat.castShadow = hat.receiveShadow = true;
  head.add(hat);

  // Som keeps her bun. The others already wear a wrap, sometimes stitched
  // into the shirt mesh. Hide just those triangles while the new fold is on.
  const covers = [...new Set(panels.map(p=>p.mesh))].map(m => {
    const ids = new Set(panels.filter(p=>p.mesh===m).flatMap(p=>p.vertices));
    const original = m.geometry.index;
    const bare = new original.constructor(original.array.filter(i=>!ids.has(i)),1);
    return {m,original,bare};
  });
  return (on, dye = [121,43,34]) => {
    hat.visible = !!on;
    hat.material.color.setRGB(...dye.map(v=>v/255),SRGBColorSpace);
    for (const {m,original,bare} of covers) m.geometry.setIndex(on ? bare : original);
  };
}
