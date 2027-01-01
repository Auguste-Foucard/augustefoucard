import onnxruntime as rt,numpy as np
o=rt.SessionOptions(); o.intra_op_num_threads=2; s=rt.InferenceSession('esr.onnx',o,providers=['CPUExecutionProvider']); I=s.get_inputs()[0].name
def up(a): return s.run(None,{I:(a.astype(np.float32)/255).transpose(2,0,1)[None]})[0][0].transpose(1,2,0).clip(0,1)
