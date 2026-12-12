import { act, renderHook } from "@testing-library/react";
import type { FunctionReference } from "convex/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useToastMutation } from "../use-toast-mutation";

const mocks = vi.hoisted(() => ({
  useMutation: vi.fn(),
  mutation: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  toastPromise: vi.fn(),
}));

vi.mock("convex/react", () => ({
  useMutation: mocks.useMutation,
}));

vi.mock("sonner", () => ({
  toast: {
    success: mocks.toastSuccess,
    error: mocks.toastError,
    promise: mocks.toastPromise,
  },
}));

// as-cast justified: a Convex mutation reference is an opaque runtime token;
// the mocked useMutation ignores its shape and tests only assert forwarding.
const fakeMutationRef = { name: "fakeMutation" } as unknown as FunctionReference<"mutation">;

const args = { id: "item-1" };

function deferred<T>() {
  let resolvePromise: ((value: T) => void) | undefined;
  let rejectPromise: ((reason?: unknown) => void) | undefined;
  const promise = new Promise<T>((resolve, reject) => {
    resolvePromise = resolve;
    rejectPromise = reject;
  });

  return {
    promise,
    resolve: (value: T) => {
      if (!resolvePromise) throw new Error("deferred promise was not initialized");
      resolvePromise(value);
    },
    reject: (reason: unknown) => {
      if (!rejectPromise) throw new Error("deferred promise was not initialized");
      rejectPromise(reason);
    },
  };
}

interface ToastPromiseConfig {
  loading: string;
  success: (data: unknown) => string;
  error: (err: unknown) => string;
}

interface ToastPromiseLifecycle {
  config: ToastPromiseConfig | undefined;
  successText: string | undefined;
  errorText: string | undefined;
}

// Drives the settle lifecycle the way sonner does: the success/error callback
// runs when the passed promise settles, and its return value is the toast text
// sonner renders. Tests assert that rendered text and the hook end-state
// (isPending, onSuccess/onError) after settling — never by invoking a captured
// callback themselves. A captured config may still be asserted for shape
// (what sonner received) while the promise is pending.
function installToastPromiseLifecycle(): ToastPromiseLifecycle {
  const lifecycle: ToastPromiseLifecycle = {
    config: undefined,
    successText: undefined,
    errorText: undefined,
  };
  mocks.toastPromise.mockImplementation((promise: Promise<unknown>, config: ToastPromiseConfig) => {
    lifecycle.config = config;
    // Mirror sonner's chain (.then(...).catch(...)): an error thrown inside
    // the success callback routes to the error callback, not an unhandled
    // rejection on a voided two-argument .then().
    void promise
      .then(async (data) => {
        lifecycle.successText = await config.success(data);
      })
      .catch(async (err: unknown) => {
        lifecycle.errorText = await config.error(err);
      });
    return promise;
  });
  return lifecycle;
}

beforeEach(() => {
  vi.clearAllMocks();
  // mockReset (not just clear) so a lifecycle implementation installed by one
  // loading-branch test cannot leak into the next test as a bare mock.
  mocks.toastPromise.mockReset();
  mocks.useMutation.mockReturnValue(mocks.mutation);
});

describe("useToastMutation", () => {
  it("forwards the mutation reference to useMutation", () => {
    mocks.mutation.mockResolvedValue("ok");

    renderHook(() => useToastMutation(fakeMutationRef));

    expect(mocks.useMutation).toHaveBeenCalledWith(fakeMutationRef);
  });

  it("returns the mutation result and toasts success without a loading message", async () => {
    const pending = deferred<string>();
    mocks.mutation.mockReturnValue(pending.promise);
    const onSuccess = vi.fn();
    const { result } = renderHook(() =>
      useToastMutation(fakeMutationRef, { successMessage: "Saved", onSuccess })
    );
    const holder: { promise: Promise<unknown> | undefined } = { promise: undefined };

    expect(result.current.isPending).toBe(false);

    act(() => {
      holder.promise = result.current.mutate(args);
    });

    expect(result.current.isPending).toBe(true);
    expect(mocks.mutation).toHaveBeenCalledWith(args);
    expect(mocks.toastSuccess).not.toHaveBeenCalled();

    await act(async () => {
      pending.resolve("created-1");
      await holder.promise;
    });

    await expect(holder.promise).resolves.toBe("created-1");
    expect(result.current.isPending).toBe(false);
    expect(mocks.toastSuccess).toHaveBeenCalledWith("$ Saved");
    expect(onSuccess).toHaveBeenCalledWith("created-1");
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(mocks.toastPromise).not.toHaveBeenCalled();
  });

  it("calls onSuccess without a success toast when no successMessage is given", async () => {
    mocks.mutation.mockResolvedValue("ok-result");
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useToastMutation(fakeMutationRef, { onSuccess }));

    let value: unknown;
    await act(async () => {
      value = await result.current.mutate(args);
    });

    expect(value).toBe("ok-result");
    expect(onSuccess).toHaveBeenCalledWith("ok-result");
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(result.current.isPending).toBe(false);
  });

  it("succeeds silently when no options are provided", async () => {
    mocks.mutation.mockResolvedValue(42);
    const { result } = renderHook(() => useToastMutation(fakeMutationRef));

    let value: unknown;
    await act(async () => {
      value = await result.current.mutate(args);
    });

    expect(value).toBe(42);
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(mocks.toastPromise).not.toHaveBeenCalled();
    expect(result.current.isPending).toBe(false);
  });

  it("toasts the configured error, calls onError, and rethrows the original error", async () => {
    const error = new Error("boom");
    mocks.mutation.mockRejectedValue(error);
    const onError = vi.fn();
    const { result } = renderHook(() =>
      useToastMutation(fakeMutationRef, { errorMessage: "Could not save", onError })
    );

    let caught: unknown;
    await act(async () => {
      try {
        await result.current.mutate(args);
      } catch (caughtError) {
        caught = caughtError;
      }
    });

    expect(caught).toBe(error);
    expect(mocks.toastError).toHaveBeenCalledWith("$ Could not save", { description: "boom" });
    expect(onError).toHaveBeenCalledWith(error);
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(result.current.isPending).toBe(false);
  });

  it("uses the default error toast when no errorMessage is given", async () => {
    mocks.mutation.mockRejectedValue(new Error("nope"));
    const { result } = renderHook(() => useToastMutation(fakeMutationRef));

    let caught: unknown;
    await act(async () => {
      try {
        await result.current.mutate(args);
      } catch (caughtError) {
        caught = caughtError;
      }
    });

    expect(caught).toBeInstanceOf(Error);
    expect(mocks.toastError).toHaveBeenCalledWith("$ Operation failed", { description: "nope" });
    expect(result.current.isPending).toBe(false);
  });

  it("normalizes a non-Error rejection for onError while rethrowing the original value", async () => {
    mocks.mutation.mockRejectedValue("plain failure");
    const onError = vi.fn();
    const { result } = renderHook(() => useToastMutation(fakeMutationRef, { onError }));

    let caught: unknown;
    await act(async () => {
      try {
        await result.current.mutate(args);
      } catch (caughtError) {
        caught = caughtError;
      }
    });

    expect(caught).toBe("plain failure");
    expect(mocks.toastError).toHaveBeenCalledWith("$ Operation failed", {
      description: "plain failure",
    });
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0]?.[0]).toEqual(new Error("plain failure"));
    expect(result.current.isPending).toBe(false);
  });

  it("uses toast.promise in the loading branch and resolves with the mutation result", async () => {
    const pending = deferred<string>();
    mocks.mutation.mockReturnValue(pending.promise);
    const lifecycle = installToastPromiseLifecycle();
    const onSuccess = vi.fn();
    const { result } = renderHook(() =>
      useToastMutation(fakeMutationRef, {
        loadingMessage: "Saving",
        successMessage: "Saved",
        errorMessage: "Could not save",
        onSuccess,
      })
    );
    const holder: { promise: Promise<unknown> | undefined } = { promise: undefined };

    act(() => {
      holder.promise = result.current.mutate(args);
    });

    expect(result.current.isPending).toBe(true);
    expect(mocks.mutation).toHaveBeenCalledWith(args);
    expect(mocks.toastPromise).toHaveBeenCalledWith(pending.promise, expect.any(Object));
    // Config-shape pin: while pending, only the config sonner received is
    // asserted; no callback is invoked by this test to drive the lifecycle.
    expect(lifecycle.config?.loading).toBe("$ Saving");
    expect(typeof lifecycle.config?.success).toBe("function");
    expect(typeof lifecycle.config?.error).toBe("function");
    expect(lifecycle.successText).toBeUndefined();
    expect(lifecycle.errorText).toBeUndefined();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();

    await act(async () => {
      pending.resolve("created-2");
      await holder.promise;
    });

    await expect(holder.promise).resolves.toBe("created-2");
    // End-state after the mocked toast.promise settles with the mutation.
    expect(lifecycle.successText).toBe("$ Saved");
    expect(lifecycle.errorText).toBeUndefined();
    expect(onSuccess).toHaveBeenCalledWith("created-2");
    expect(result.current.isPending).toBe(false);
  });

  it("defaults the loading-branch success text when no successMessage is given", async () => {
    mocks.mutation.mockResolvedValue("done");
    const lifecycle = installToastPromiseLifecycle();
    const { result } = renderHook(() =>
      useToastMutation(fakeMutationRef, { loadingMessage: "Working" })
    );
    const holder: { promise: Promise<unknown> | undefined } = { promise: undefined };

    act(() => {
      holder.promise = result.current.mutate(args);
    });

    // Config-shape pin while pending; the settle below is driven by the
    // mocked toast.promise, not by invoking a captured callback.
    expect(lifecycle.config?.loading).toBe("$ Working");
    expect(lifecycle.successText).toBeUndefined();

    await act(async () => {
      await holder.promise;
    });

    await expect(holder.promise).resolves.toBe("done");
    expect(lifecycle.successText).toBe("$ Operation successful");
    expect(lifecycle.errorText).toBeUndefined();
    expect(result.current.isPending).toBe(false);
  });

  it("handles loading-branch errors through the toast.promise settle lifecycle", async () => {
    const pending = deferred<string>();
    mocks.mutation.mockReturnValue(pending.promise);
    const lifecycle = installToastPromiseLifecycle();
    const error = new Error("boom");
    const onError = vi.fn();
    const { result } = renderHook(() =>
      useToastMutation(fakeMutationRef, {
        loadingMessage: "Saving",
        errorMessage: "Could not save",
        onError,
      })
    );
    const holder: { promise: Promise<unknown> | undefined } = { promise: undefined };

    act(() => {
      holder.promise = result.current.mutate(args);
      void holder.promise?.catch(() => undefined);
    });

    expect(result.current.isPending).toBe(true);
    // Config-shape pin while pending; no callback is invoked by this test.
    expect(lifecycle.config?.loading).toBe("$ Saving");
    expect(typeof lifecycle.config?.error).toBe("function");
    expect(lifecycle.errorText).toBeUndefined();
    expect(onError).not.toHaveBeenCalled();

    await act(async () => {
      pending.reject(error);
      await holder.promise?.catch(() => undefined);
    });

    await expect(holder.promise).rejects.toBe(error);
    // End-state after the mocked toast.promise settles with the mutation.
    expect(lifecycle.errorText).toBe("$ Could not save: boom");
    expect(lifecycle.successText).toBeUndefined();
    expect(onError).toHaveBeenCalledWith(error);
    expect(result.current.isPending).toBe(false);
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
  });

  it("routes a throwing onSuccess into the loading-branch error end-state", async () => {
    mocks.mutation.mockResolvedValue("created-3");
    const lifecycle = installToastPromiseLifecycle();
    const thrown = new Error("callback boom");
    const onSuccess = vi.fn(() => {
      throw thrown;
    });
    const onError = vi.fn();
    const { result } = renderHook(() =>
      useToastMutation(fakeMutationRef, {
        loadingMessage: "Saving",
        successMessage: "Saved",
        errorMessage: "Could not save",
        onSuccess,
        onError,
      })
    );
    const holder: { promise: Promise<unknown> | undefined } = { promise: undefined };

    act(() => {
      holder.promise = result.current.mutate(args);
      void holder.promise?.catch(() => undefined);
    });

    expect(result.current.isPending).toBe(true);
    expect(lifecycle.config?.loading).toBe("$ Saving");

    await act(async () => {
      await holder.promise?.catch(() => undefined);
    });

    // The mutation itself resolves; sonner's .catch routes the error thrown
    // by onSuccess into the error callback, so the error end-state wins.
    await expect(holder.promise).resolves.toBe("created-3");
    expect(onSuccess).toHaveBeenCalledWith("created-3");
    expect(lifecycle.errorText).toBe("$ Could not save: callback boom");
    expect(lifecycle.successText).toBeUndefined();
    expect(onError).toHaveBeenCalledWith(thrown);
    expect(result.current.isPending).toBe(false);
  });

  it("falls back to String(err) in the loading-branch error text for non-Errors", async () => {
    // The mutation rejects with a non-Error, so the settle lifecycle reaches
    // the `String(err)` fallback itself ("plain string".message is undefined).
    mocks.mutation.mockRejectedValue("plain string");
    const lifecycle = installToastPromiseLifecycle();
    const { result } = renderHook(() =>
      useToastMutation(fakeMutationRef, { loadingMessage: "Saving" })
    );
    const holder: { promise: Promise<unknown> | undefined } = { promise: undefined };

    act(() => {
      holder.promise = result.current.mutate(args);
      void holder.promise?.catch(() => undefined);
    });

    expect(lifecycle.config?.loading).toBe("$ Saving");
    expect(lifecycle.errorText).toBeUndefined();

    await act(async () => {
      await holder.promise?.catch(() => undefined);
    });

    await expect(holder.promise).rejects.toBe("plain string");
    expect(lifecycle.errorText).toBe("$ Operation failed: plain string");
    expect(lifecycle.successText).toBeUndefined();
    expect(result.current.isPending).toBe(false);
  });

  it("skips the loading branch when loadingMessage is empty", async () => {
    mocks.mutation.mockResolvedValue("empty-loading");
    const { result } = renderHook(() =>
      useToastMutation(fakeMutationRef, { loadingMessage: "", successMessage: "Saved" })
    );

    let value: unknown;
    await act(async () => {
      value = await result.current.mutate(args);
    });

    expect(value).toBe("empty-loading");
    expect(mocks.toastPromise).not.toHaveBeenCalled();
    expect(mocks.toastSuccess).toHaveBeenCalledWith("$ Saved");
    expect(result.current.isPending).toBe(false);
  });
});
