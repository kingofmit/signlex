/**
 * Tests for @signlex/react hooks and components.
 *
 * @vitest-environment happy-dom
 */

import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import type { ReactNode } from "react";
import { generateKeyPair } from "@signlex/crypto";
import type { SignerIdentity, VerificationClaim } from "@signlex/core";
import {
  SignLexProvider,
  useSignLex,
  useSign,
  useVerify,
  useAuditLog,
  SignOffButton,
} from "../src/index";

const SIGNER: SignerIdentity = {
  id: "judge-react-001",
  name: "Judge React Testwell",
  role: "Judge",
  jurisdiction: "us-test",
};

const VERIFICATION: VerificationClaim = {
  authorityType: "statute",
  citation: "42 U.S.C. § 1983",
  verified: true,
};

function makeWrapper(overrides?: Record<string, unknown>) {
  const kp = generateKeyPair();
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <SignLexProvider keyPair={kp} {...overrides}>
        {children}
      </SignLexProvider>
    );
  };
}

// ─── useSignLex ──────────────────────────────────────────────

describe("useSignLex", () => {
  it("provides context within a provider", () => {
    const { result } = renderHook(() => useSignLex(), {
      wrapper: makeWrapper(),
    });
    expect(result.current.log).toBeDefined();
    expect(result.current.keyPair.publicKey).toHaveLength(64);
  });

  it("throws when used outside a provider", () => {
    expect(() => {
      renderHook(() => useSignLex());
    }).toThrow("useSignLex must be used within a <SignLexProvider>");
  });
});

// ─── useSign ─────────────────────────────────────────────────

describe("useSign", () => {
  it("signs a document and returns the record", () => {
    const { result } = renderHook(
      () =>
        useSign({
          document: "Legal brief content",
          documentLabel: "Brief",
          signer: SIGNER,
          verifications: [VERIFICATION],
        }),
      { wrapper: makeWrapper() },
    );

    expect(result.current.record).toBeNull();
    expect(result.current.error).toBeNull();

    act(() => {
      result.current.sign();
    });

    expect(result.current.record).not.toBeNull();
    expect(result.current.record!.signer.name).toBe("Judge React Testwell");
    expect(result.current.record!.signature).toBeTruthy();
    expect(result.current.error).toBeNull();
  });

  it("captures errors when verifications are empty and required", () => {
    const wrapper = makeWrapper({ config: { requireVerifications: true } });

    const { result } = renderHook(
      () =>
        useSign({
          document: "test",
          signer: SIGNER,
          verifications: [],
        }),
      { wrapper },
    );

    // sign() throws — catch it and verify the error was set
    let caught: Error | null = null;
    act(() => {
      try {
        result.current.sign();
      } catch (e) {
        caught = e as Error;
      }
    });

    expect(caught).not.toBeNull();
    expect(caught!.message).toContain("verification claim");
    expect(result.current.error).not.toBeNull();
    expect(result.current.error!.message).toContain("verification claim");
  });
});

// ─── useVerify ───────────────────────────────────────────────

describe("useVerify", () => {
  it("verifies an existing record", () => {
    // Use a combined hook to share the same provider instance
    const wrapper = makeWrapper();

    const { result } = renderHook(
      () => {
        const signHook = useSign({
          document: "verify me",
          signer: SIGNER,
          verifications: [VERIFICATION],
        });
        const verifyHook = useVerify();
        return { signHook, verifyHook };
      },
      { wrapper },
    );

    // Sign a record
    let recordId: string;
    act(() => {
      const rec = result.current.signHook.sign();
      recordId = rec.id;
    });

    // Verify it
    act(() => {
      result.current.verifyHook.verify(recordId!);
    });

    expect(result.current.verifyHook.result).not.toBeNull();
    expect(result.current.verifyHook.result!.valid).toBe(true);
    expect(result.current.verifyHook.result!.cryptoValid).toBe(true);
  });

  it("returns invalid for nonexistent record", () => {
    const { result } = renderHook(() => useVerify(), {
      wrapper: makeWrapper(),
    });

    act(() => {
      result.current.verify("nonexistent-id");
    });

    expect(result.current.result!.valid).toBe(false);
  });
});

// ─── useAuditLog ─────────────────────────────────────────────

describe("useAuditLog", () => {
  it("queries and counts records", () => {
    const wrapper = makeWrapper();

    const { result } = renderHook(
      () => {
        const signHook = useSign({
          document: "audit log test",
          signer: SIGNER,
          verifications: [VERIFICATION],
        });
        const logHook = useAuditLog();
        return { signHook, logHook };
      },
      { wrapper },
    );

    act(() => {
      result.current.signHook.sign();
      result.current.signHook.sign();
      result.current.signHook.sign();
    });

    expect(result.current.logHook.count()).toBe(3);
    expect(result.current.logHook.all()).toHaveLength(3);

    const filtered = result.current.logHook.query({ signerId: "judge-react-001" });
    expect(filtered).toHaveLength(3);
  });

  it("verifies chain integrity", () => {
    const wrapper = makeWrapper();

    const { result } = renderHook(
      () => {
        const signHook = useSign({
          document: "chain test",
          signer: SIGNER,
          verifications: [VERIFICATION],
        });
        const logHook = useAuditLog();
        return { signHook, logHook };
      },
      { wrapper },
    );

    act(() => {
      result.current.signHook.sign();
      result.current.signHook.sign();
    });

    expect(result.current.logHook.verifyChain()).toBe(-1); // valid
  });
});

// ─── SignOffButton ────────────────────────────────────────────

describe("SignOffButton", () => {
  const KP = generateKeyPair();

  it("renders with default label", () => {
    render(
      <SignLexProvider keyPair={KP}>
        <SignOffButton
          document="test"
          signer={SIGNER}
          verifications={[VERIFICATION]}
        />
      </SignLexProvider>,
    );

    const button = screen.getByRole("button");
    expect(button.textContent).toBe("Sign Off");
  });

  it("renders with custom label", () => {
    render(
      <SignLexProvider keyPair={KP}>
        <SignOffButton
          document="test"
          signer={SIGNER}
          verifications={[VERIFICATION]}
          label="Approve & Sign"
        />
      </SignLexProvider>,
    );

    expect(screen.getByRole("button").textContent).toBe("Approve & Sign");
  });

  it("signs on click and disables itself", () => {
    const onSign = vi.fn();

    render(
      <SignLexProvider keyPair={KP}>
        <SignOffButton
          document="motion to dismiss"
          documentLabel="Motion"
          signer={SIGNER}
          verifications={[VERIFICATION]}
          onSign={onSign}
        />
      </SignLexProvider>,
    );

    const button = screen.getByRole("button") as HTMLButtonElement;
    expect(button.disabled).toBe(false);

    fireEvent.click(button);

    expect(onSign).toHaveBeenCalledTimes(1);
    expect(onSign.mock.calls[0][0]).toHaveProperty("id");
    expect(onSign.mock.calls[0][0]).toHaveProperty("signature");
    expect(button.disabled).toBe(true);
    expect(button.textContent).toBe("Signed");
  });

  it("calls onError when signing fails", () => {
    const onError = vi.fn();

    render(
      <SignLexProvider keyPair={KP} config={{ requireVerifications: true }}>
        <SignOffButton
          document="test"
          signer={SIGNER}
          verifications={[]}
          onError={onError}
        />
      </SignLexProvider>,
    );

    fireEvent.click(screen.getByRole("button"));

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0]).toBeInstanceOf(Error);
  });

  it("respects disabled prop", () => {
    render(
      <SignLexProvider keyPair={KP}>
        <SignOffButton
          document="test"
          signer={SIGNER}
          verifications={[VERIFICATION]}
          disabled={true}
        />
      </SignLexProvider>,
    );

    expect((screen.getByRole("button") as HTMLButtonElement).disabled).toBe(true);
  });

  it("applies className", () => {
    render(
      <SignLexProvider keyPair={KP}>
        <SignOffButton
          document="test"
          signer={SIGNER}
          verifications={[VERIFICATION]}
          className="btn-primary"
        />
      </SignLexProvider>,
    );

    expect(screen.getByRole("button").className).toContain("btn-primary");
  });
});
