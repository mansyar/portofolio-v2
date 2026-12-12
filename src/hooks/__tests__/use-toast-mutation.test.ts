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

function toastPromiseConfig(): ToastPromiseConfig {
  const call = mocks.toastPromise.mock.calls[0];
  if (!call) throw new Error("expected toast.promise to have been called");
  // as-cast justified: the config is captured from an untyped vi.fn() mock, so
  // its runtime shape is asserted here once for the loading-branch tests.
  return call[1] as ToastPromiseConfig;
}

beforeEach(() => {
  vi.clearAllMocks();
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

    const config = toastPromiseConfig();
    expect(config.loading).toBe("$ Saving");
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();

    let successToastText = "";
    act(() => {
      successToastText = config.success("created-2");
    });

    expect(successToastText).toBe("$ Saved");
    expect(onSuccess).toHaveBeenCalledWith("created-2");
    expect(result.current.isPending).toBe(false);

    await act(async () => {
      pending.resolve("created-2");
      await holder.promise;
    });

    await expect(holder.promise).resolves.toBe("created-2");
  });

  it("defaults the loading-branch success text when no successMessage is given", async () => {
    mocks.mutation.mockResolvedValue("done");
    const { result } = renderHook(() =>
      useToastMutation(fakeMutationRef, { loadingMessage: "Working" })
    );
    const holder: { promise: Promise<unknown> | undefined } = { promise: undefined };

    act(() => {
      holder.promise = result.current.mutate(args);
    });

    const config = toastPromiseConfig();
    expect(config.loading).toBe("$ Working");

    let successToastText = "";
    act(() => {
      successToastText = config.success("done");
    });

    expect(successToastText).toBe("$ Operation successful");
    expect(result.current.isPending).toBe(false);

    await act(async () => {
      await holder.promise;
    });
    await expect(holder.promise).resolves.toBe("done");
  });

  it("handles loading-branch errors through the toast.promise error callback", async () => {
    const error = new Error("boom");
    mocks.mutation.mockRejectedValue(error);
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

    const config = toastPromiseConfig();
    let errorToastText = "";
    act(() => {
      errorToastText = config.error(error);
    });

    expect(errorToastText).toBe("$ Could not save: boom");
    expect(onError).toHaveBeenCalledWith(error);
    expect(result.current.isPending).toBe(false);
    expect(mocks.toastError).not.toHaveBeenCalled();

    await expect(holder.promise).rejects.toBe(error);
  });

  it("falls back to String(err) in the loading-branch error text for non-Errors", async () => {
    mocks.mutation.mockRejectedValue(new Error("kaput"));
    const { result } = renderHook(() =>
      useToastMutation(fakeMutationRef, { loadingMessage: "Saving" })
    );
    const holder: { promise: Promise<unknown> | undefined } = { promise: undefined };

    act(() => {
      holder.promise = result.current.mutate(args);
      void holder.promise?.catch(() => undefined);
    });

    const config = toastPromiseConfig();

    let errorToastText = "";
    act(() => {
      errorToastText = config.error("plain string");
    });

    expect(errorToastText).toBe("$ Operation failed: plain string");

    await expect(holder.promise).rejects.toBeInstanceOf(Error);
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
