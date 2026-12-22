import * as T from "three";

// A single full-screen pass keeps the peripheral smear, grain and lens flare cheap.
export function film(renderer) {
  const target = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: true,
    colorSpace: T.SRGBColorSpace,
  });
  const screen = new T.Scene();
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const uniforms = {
    frame: { value: target.texture },
    tick: { value: 0 },
    rush: { value: 0 },
    stain: { value: 0 },
    infrared: {value:0},
    fever: {value:0},
    blink: { value: 0 },
    size: { value: new T.Vector2() },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
    varying vec2 v;
    uniform sampler2D frame;
    uniform float tick,rush,stain,blink,infrared,fever;
    uniform vec2 size;
    void main(){
      vec2 p=v-.5;
      float edge=dot(p,p);
      vec2 d=p*edge*(.005+.02*rush);
      float lens=sin(3.7*tick/23.+edge*11.)*.034;
      vec2 uv=v-d*2.-p*edge*(.053+fever*(.105+lens));
      uv.x+=fever*edge*.009*sin(tick*.24+p.y*11.);
      vec3 c=texture2D(frame,uv).rgb;
      c.r=texture2D(frame,uv+d).r;
      c.b=texture2D(frame,uv-d).b;
      vec3 bloom=vec3(0.);
      for(int i=1;i<=4;i++){
        vec2 r=vec2(float(i)*float(i)*2.4,0.)/size;
        bloom+=texture2D(frame,uv+r).rgb+texture2D(frame,uv-r).rgb;
        bloom+=texture2D(frame,uv+r.yx).rgb+texture2D(frame,uv-r.yx).rgb;
      }
      c+=max(bloom/16.-.15,vec3(0.))*.42;
      vec3 streak=vec3(0.);
      for(int i=1;i<=5;i++) streak+=texture2D(frame,uv-d*float(i)*2.2).rgb;
      c=mix(c,streak*.2,min(.7,edge*rush*2.1));
      float luma=dot(c,vec3(.25,.66,.09));
      vec3 phosphor=vec3(.49,1.,.61)*(.009+1.45*pow(luma,.81));
      phosphor*=1.-.064*sin(gl_FragCoord.y*2.8);
      c=mix(c,phosphor,infrared*.96);
      c*=1.-smoothstep(.02,.53,edge)*.83;
      c+=vec3(.28,.003,.001)*edge*stain;
      float noise=fract(52.982*fract(dot(gl_FragCoord.xy+tick,vec2(.06711,.00584))));
      c=pow(max(c,vec3(0.)),vec3(1.04))*1.04;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(noise-.5)*(.049+.048*infrared+.018*fever);
      gl_FragColor.rgb*=1.-smoothstep(.51-.58*blink,.65-.58*blink,abs(p.y));
    }`,
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat));
  return (scene, camera, time, rush, stain, blink, infrared, fever) => {
    const size = renderer.getDrawingBufferSize(uniforms.size.value);
    target.setSize(size.x, size.y);
    uniforms.tick.value = Math.floor(time * 23);
    uniforms.rush.value = rush;
    uniforms.stain.value = stain;
    uniforms.blink.value = blink;
    uniforms.infrared.value=infrared;
    uniforms.fever.value=fever;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(screen, lens);
  };
}
