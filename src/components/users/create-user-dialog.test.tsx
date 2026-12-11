import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { authApi, usersApi } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/client";
import type { UserDetail } from "@/lib/api/types";
import { renderApp } from "@/test/utils";
import { CreateUserDialog, generatePassword, passwordProblem } from "./create-user-dialog";

vi.mock("@/lib/api/endpoints", () => ({ usersApi: { create: vi.fn() }, authApi: { me: vi.fn() } }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));
const create = vi.mocked(usersApi.create);
const me = vi.mocked(authApi.me);

const detail = { user: { id: "new1", name: "Riya Sen", email: "riya@example.com" }, wallet: { available: 1_000_00 } } as unknown as UserDetail;

beforeEach(() => {
  create.mockReset();
  me.mockResolvedValue({ id: "a1", name: "Admin", email: "a@x.com", role: "admin", totpEnabled: false });
});

async function fillForm(password = "Fresh$tart2026") {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Name"), "Riya Sen");
  await user.type(screen.getByLabelText("Email"), "riya@example.com");
  await user.type(screen.getByLabelText("Password"), password);
  return user;
}

describe("generated passwords", () => {
  it("always pass the sign-up rules", () => {
    for (let i = 0; i < 200; i += 1) expect(passwordProblem(generatePassword())).toBeNull();
  });
});

describe("CreateUserDialog", () => {
  it("creates a player and shows the sign-in details once", async () => {
    create.mockResolvedValue(detail);
    renderApp(<CreateUserDialog open onOpenChange={vi.fn()} />);
    const user = await fillForm();
    await user.click(screen.getByRole("button", { name: "Create account" }));
    await waitFor(() => expect(create).toHaveBeenCalledWith({ name: "Riya Sen", email: "riya@example.com", password: "Fresh$tart2026", role: "user" }));
    expect(await screen.findByLabelText("Sign-in details")).toHaveTextContent("Email: riya@example.com Password: Fresh$tart2026");
    expect(screen.getByText(/has 1,000 tokens to start/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open their page" })).toHaveAttribute("href", "/users/new1");
  });

  it("says what's wrong with a weak password before sending", async () => {
    renderApp(<CreateUserDialog open onOpenChange={vi.fn()} />);
    const user = await fillForm("weakpass");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(screen.getByText("At least 10 characters")).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });

  it("points at the email when it's already taken", async () => {
    create.mockRejectedValue(new ApiError(409, "EMAIL_TAKEN", "An account with this email already exists"));
    renderApp(<CreateUserDialog open onOpenChange={vi.fn()} />);
    const user = await fillForm();
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("An account with this email already exists.")).toBeInTheDocument();
  });

  it("offers the admin account type to a superadmin only", async () => {
    renderApp(<CreateUserDialog open onOpenChange={vi.fn()} />);
    await waitFor(() => expect(me).toHaveBeenCalled());
    expect(screen.queryByText("Account type")).not.toBeInTheDocument();
  });
});
