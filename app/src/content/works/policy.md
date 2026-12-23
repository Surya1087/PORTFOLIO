---
banner: ./policy.svg
---
Ask a question about an insurance PDF and follow the answer back to a page in the original document. PolicyLens combines keyword search with embeddings, then reranks the passages before generating an answer.

The claim checker extracts fields from a medical bill and returns the relevant policy wording verbatim. It leaves the coverage decision to the reviewer.

Five agents handle questions, summaries, risk analysis, policy comparisons and claim checks. Each policy has its own ChromaDB index to keep evidence separate. Pydantic checks the structured responses from Llama 3.3 70B.

[View source on GitHub](https://github.com/Surya1087/PolicyLens)
