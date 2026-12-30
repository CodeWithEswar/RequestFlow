"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  createRequestSchema,
  type CreateRequestInput,
} from "@/schemas/request.schema";

export function useCreateRequestForm(defaultValues?: CreateRequestInput) {
  return useForm<CreateRequestInput>({
    resolver: zodResolver(createRequestSchema),
    defaultValues: defaultValues ?? {
      title: "",
      description: "",
    },
    mode: "onBlur",
    reValidateMode: "onChange",
    shouldFocusError: true,
  });
}
