import { fetcher } from "../utils/fetcher";
import type { paths } from "./schema";

export const rgsFetcher = {
  post: async function post<
    T extends keyof paths,
    TResponse = paths[T]["post"]["responses"][200]["content"]["application/json"],
  >(options: {
    url: T;
    rgsUrl: string;
    variables?: paths[T]["post"]["requestBody"]["content"]["application/json"];
  }): Promise<TResponse> {
    const response = await fetcher({
      method: "POST",
      variables: options.variables,
      endpoint: `https://${options.rgsUrl}${options.url}`,
    });

    if (response.status !== 200) console.error("error", response);
    const data = await response.json();
    return data as TResponse;
  },

  get: async function get<T>(options: { url: string; rgsUrl: string }): Promise<T> {
    const response = await fetcher({
      method: "GET",
      endpoint: `https://${options.rgsUrl}${options.url}`,
    });

    if (response.status !== 200) console.error("error", response);
    const data = await response.json();
    return data;
  },
};
