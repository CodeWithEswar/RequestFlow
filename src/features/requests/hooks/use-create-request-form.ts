"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  createRequestSchema,
  type CreateRequestInput,
} from "@/schemas/request.schema";

export function useCreateRequestForm() {
  return useForm<CreateRequestInput>({
    resolver: zodResolver(createRequestSchema),
    defaultValues: {
      title: "",
      description: "",
    },
    mode: "onBlur",
    reValidateMode: "onChange",
    shouldFocusError: true,
  });
}
