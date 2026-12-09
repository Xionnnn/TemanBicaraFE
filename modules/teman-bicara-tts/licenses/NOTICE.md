# Bundled speech components

TemanBicara uses sherpa-onnx 2.0.3 (Apache-2.0), Copyright Xiaomi Corporation
and the sherpa-onnx contributors, and the Supertonic 3 INT8 voice model by
Supertone Inc. (OpenRAIL-M). The model was converted for sherpa-onnx by its
contributors. These components retain their own licenses; the application's
license does not replace them.

Runtime: https://github.com/k2-fsa/sherpa-onnx/tree/v2.0.3

Model conversion: https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models

Original model and license: https://huggingface.co/supertone-oss-archive/supertonic-3

The original model includes multiple languages and speaker styles. TemanBicara
exposes Indonesian only, speaker 0, speed 1.0, without voice cloning or reference
audio. No weights have been trained or modified by this application. The INT8
conversion is distributed by the sherpa-onnx project.

The runtime AAR also contains ONNX Runtime 1.28.2 (MIT), Copyright Microsoft
Corporation. Its license and ThirdPartyNotices are included alongside this file.
See the full license files, including the model's use restrictions.
