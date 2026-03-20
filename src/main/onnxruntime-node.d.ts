declare module 'onnxruntime-node' {
    interface InferenceSessionOptions {
        executionProviders: string[]
    }
    class InferenceSession {
        static create(path: string, options?: InferenceSessionOptions): Promise<InferenceSession>
        run(feeds: Record<string, Tensor>): Promise<Record<string, Tensor>>
    }
    class Tensor {
        constructor(type: string, data: Float32Array, dims: number[])
        data: Float32Array
    }
    export { InferenceSession, Tensor }
}