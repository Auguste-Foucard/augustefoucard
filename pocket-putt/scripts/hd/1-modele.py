# Convertit le modèle ESRGAN (MIT) en ONNX pour l'exécuter sur processeur.
import json,numpy as np,onnx; from onnx import helper as H, numpy_helper as N, TensorProto as T
D='up/node_modules/@upscalerjs/esrgan-thick/models/x4/'; j=json.load(open(D+'model.json')); cfg=j['modelTopology']['model_config']['config']
buf=b''.join(open(D+p,'rb').read() for g in j['weightsManifest'] for p in g['paths']); init=[]; o=0
for g in j['weightsManifest']:
    for w in g['weights']:
        q=w.get('quantization'); n=int(np.prod(w['shape'])); dt=np.dtype(q['dtype'] if q else w['dtype']); a=np.frombuffer(buf,dt,n,o).astype(np.float32); o+=n*dt.itemsize
        if q and 'scale' in q: a=a*q['scale']+q['min']
        a=a.reshape(w['shape']); a=a.transpose(3,2,0,1) if a.ndim==4 else a; init.append(N.from_array(np.ascontiguousarray(a),w['name']))
init.append(N.from_array(np.array(.2,np.float32),'beta')); nd=[]; names={i.name for i in init}
for l in cfg['layers']:
    c,n,k=l['class_name'],l['name'],l['config']; i=[t[0] for t in l['inbound_nodes'][0]] if l['inbound_nodes'] else []
    if c=='InputLayer': inp=n
    elif c=='Conv2D':
        r=k['activation']=='relu'; nd.append(H.make_node('Conv',[i[0],n+'/kernel']+([n+'/bias'] if k['use_bias'] else []),[n+('_c' if r else '')],auto_pad='SAME_UPPER')); 
        if r: nd.append(H.make_node('Relu',[n+'_c'],[n]))
    elif c=='Concatenate': nd.append(H.make_node('Concat',i,[n],axis=1))
    elif c=='Activation': nd.append(H.make_node('Relu',i,[n]))
    elif c=='MultiplyBeta': nd.append(H.make_node('Mul',[i[0],'beta'],[n]))
    elif c=='Add': nd.append(H.make_node('Sum',i,[n]))
    elif c.startswith('PixelShuffle'): nd.append(H.make_node('DepthToSpace',i,[n],blocksize=4,mode='DCR' if False else 'CRD' if False else 'DCR'))
    else: raise SystemExit(c)
    last=n
g=H.make_graph(nd,'g',[H.make_tensor_value_info(inp,T.FLOAT,[1,3,None,None])],[H.make_tensor_value_info(last,T.FLOAT,None)],init)
m=H.make_model(g,opset_imports=[H.make_opsetid('',17)],ir_version=8); onnx.save(m,'esr.onnx'); print(inp,last,len(nd))
