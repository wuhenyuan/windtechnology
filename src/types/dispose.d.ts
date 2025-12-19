interface IDisposable {
  dispose(): void;
}

type MyDisposable = (() => void) & {
  /** 添加一个可释放对象 */
  add<T extends IDisposable>(d: T): T;

  /** 添加一个函数，内部会包装成 IDisposable */
  addFn(fn: () => void): IDisposable;
};