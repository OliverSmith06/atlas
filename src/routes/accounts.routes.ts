import { Router } from "express";
import { listAccounts, getAccount, UpBankApiError } from "../integrations/up-bank";

export const accountsRouter = Router();

accountsRouter.get("/", async (_req, res) => {
  try {
    const accounts = await listAccounts();
    res.json(accounts);
  } catch (error) {
    if (error instanceof UpBankApiError) {
      res.status(error.status).json({ error: error.detail });
      return;
    }
    throw error;
  }
});

accountsRouter.get("/:id", async (req, res) => {
  try {
    const account = await getAccount(req.params.id);
    res.json(account);
  } catch (error) {
    if (error instanceof UpBankApiError) {
      res.status(error.status).json({ error: error.detail });
      return;
    }
    throw error;
  }
});
