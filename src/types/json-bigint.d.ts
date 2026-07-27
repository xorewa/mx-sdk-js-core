declare module "json-bigint" {
    interface JsonBigInt {
        parse(text: string): unknown;
        stringify(value: unknown): string;
    }

    interface JsonBigIntOptions {
        constructorAction?: string;
    }

    interface JsonBigIntFactory {
        (options?: JsonBigIntOptions): JsonBigInt;
        parse(text: string): unknown;
        stringify(value: unknown): string;
    }

    const jsonBigIntFactory: JsonBigIntFactory;
    export default jsonBigIntFactory;
}
