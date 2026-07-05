import { Router } from "express";
import { listTransactions, getTransaction, UpBankApiError } from "../integrations/up-bank";

export const transactionsRouter = Router();

transactionsRouter.get("/", async (req, res) => {
  try {
    const { accountId, since, until } = req.query;
    const transactions = await listTransactions({
      accountId: typeof accountId === "string" ? accountId : undefined,
      since: typeof since === "string" ? since : undefined,
      until: typeof until === "string" ? until : undefined,
    });
    res.json(transactions);
  } catch (error) {
    if (error instanceof UpBankApiError) {
      res.status(error.status).json({ error: error.detail });
      return;
    }
    throw error;
  }
});

transactionsRouter.get("/:id", async (req, res) => {
  try {
    const transaction = await getTransaction(req.params.id);
    res.json(transaction);
  } catch (error) {
    if (error instanceof UpBankApiError) {
      res.status(error.status).json({ error: error.detail });
      return;
    }
    throw error;
  }
});
