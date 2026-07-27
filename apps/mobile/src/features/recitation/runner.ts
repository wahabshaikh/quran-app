/**
 * ONNX runtime seam for on-device recitation recognition.
 *
 * `@tilawa/core` is pure TypeScript with zero native dependencies — you inject
 * an ONNX session behind a small interface. We keep that seam rather than
 * importing `onnxruntime-react-native` here, for a concrete reason:
 *
 *   Metro resolves `require`/`import` statically. If this module imported the
 *   runtime directly, every build would need the native ONNX module present,
 *   even though recitation is an OPTIONAL ~88 MB download that most users will
 *   never enable. Injecting it keeps the base app free of the dependency.
 *
 * The app calls `setOnnxRuntime(ort)` once, from the screen that owns the
 * recitation feature, after the user has opted in and the model has downloaded.
 *
 * See docs/RECITATION.md.
 */
import type { SessionRunner } from '@tilawa/core';

/**
 * The slice of `onnxruntime-react-native` we actually use. Typed structurally so
 * this file never imports the package.
 */
export type OnnxTensor = { data: unknown; dims: readonly number[] };

export type OnnxRuntimeLike = {
  InferenceSession: {
    create(pathOrBuffer: string): Promise<{
      run(feeds: Record<string, OnnxTensor>): Promise<Record<string, OnnxTensor>>;
      outputNames: readonly string[];
    }>;
  };
  Tensor: new (
    type: 'float32' | 'int64',
    data: Float32Array | BigInt64Array,
    dims: number[]
  ) => OnnxTensor;
};

let ort: OnnxRuntimeLike | null = null;

/** Call once, with `import * as ort from 'onnxruntime-react-native'`. */
export function setOnnxRuntime(runtime: OnnxRuntimeLike): void {
  ort = runtime;
}

export function isRuntimeAvailable(): boolean {
  return ort !== null;
}

/**
 * Builds a Tilawa `SessionRunner` over a model file on disk.
 *
 * React Native cannot hand ORT an ArrayBuffer, so the model must be a real file
 * path in the documents directory — see `assets.ts`, which downloads it there.
 */
export async function createRecitationRunner(modelPath: string): Promise<SessionRunner> {
  if (!ort) {
    throw new Error(
      'ONNX runtime not registered. Call setOnnxRuntime() before starting recitation.'
    );
  }

  const session = await ort.InferenceSession.create(modelPath);

  return {
    async run(audio: Float32Array) {
      const input = new ort!.Tensor('float32', audio, [1, audio.length]);
      const length = new ort!.Tensor(
        'int64',
        BigInt64Array.from([BigInt(audio.length)]),
        [1]
      );

      const results = await session.run({ audio_signal: input, length });
      const output = results[session.outputNames[0]];
      const [, timeSteps, vocabSize] = output.dims as number[];

      return {
        logprobs: output.data as Float32Array,
        timeSteps,
        vocabSize,
      };
    },
  };
}
