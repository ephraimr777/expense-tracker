import {
  chatWithFinancialAssistant,
  clearAssistantHistory,
  getAssistantHistory,
} from "../services/assistantService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getHistory = asyncHandler(async (req, res) => {
  const data = await getAssistantHistory(req.user.id);
  res.status(200).json({
    success: true,
    data,
  });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const result = await chatWithFinancialAssistant(req.user.id, req.body.message);
  res.status(201).json({
    success: true,
    data: result,
  });
});

export const deleteHistory = asyncHandler(async (req, res) => {
  await clearAssistantHistory(req.user.id);
  res.status(200).json({
    success: true,
    message: "Assistant conversation history cleared.",
  });
});
