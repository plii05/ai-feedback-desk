# Feedback Desk live pilot · 2026-12-09

44 held-out PowerToys issues across nine product areas, using gpt-4.1-mini-2025-04-14 and the same reference labels for both methods. Full-batch attempts failed ID coverage checks. In the area-batched comparison each method received the same area boundaries. Rejected areas count against coverage. Within the seven mutually accepted areas, all 32 issues were compared against the human reference, with 76 within-area candidate pairs and 12 labeled matches.

| Method | Valid issues | Correct / false / missed pairs on shared subset | F1 | Final requests | Estimated final cost |
| --- | ---: | ---: | ---: | ---: | ---: |
| Single pass | 40/44 | 10 / 0 / 2 | 90.9% | 11 | $0.01414 |
| Extract, group, cite | 32/44 | 11 / 21 / 1 | 50.0% | 32 | $0.02169 |

PowerRename failed verbatim evidence validation for the single pass. Both PowerRename and Mouse Without Borders failed group preservation in the staged report. The final artifacts contain the accepted snapshots, rejected areas, input and token accounting. Across all attempts, including failed pilots, estimated API usage cost $0.08078. Provider billing is authoritative.

- The staged report grouped seven separate Command Palette issues together, yielding all 21 false pairs. One concerns [disk writes while idle](https://github.com/microsoft/PowerToys/issues/52282), another requests [time-zone labels](https://github.com/microsoft/PowerToys/issues/52316).
- The staged report correctly connected two CursorHide reports about a missing pointer on the [login screen](https://github.com/microsoft/PowerToys/issues/52030) and [lock screen](https://github.com/microsoft/PowerToys/issues/52178). Single pass split them.
- The single-pass summary of the time-zone request is supported by its quoted issue excerpt. The staged Command Palette summary had valid verbatim evidence, yet combined issues needing different verification steps. Verbatim coverage alone cannot establish claim support.

The pilot favors single-pass suggestions for human review on this snapshot. The partial coverage, single reference reviewer, single final run and area batching limit generalization. See the [whole-batch attempt](https://github.com/plii05/ai-feedback-desk/actions/runs/48275269938), [initial area-batched attempt](https://github.com/plii05/ai-feedback-desk/actions/runs/48275893971) and [final run with downloadable artifacts](https://github.com/plii05/ai-feedback-desk/actions/runs/48276624154).

## Reproduce the comparison offline

Run `npm run evaluate:pilot` from the repository root with Node.js 20 or newer. The two snapshots in `eval/pilot/` are the original accepted outputs from the final run linked above. The command reads the reference labels and recomputes the metrics without dependencies, network access or an API key.

Coverage uses all held-out IDs. Pair scores use the intersection of accepted IDs and include every predicted pair on that intersection, including cross-area errors if present. The within-area pair count describes the dataset. Topic and quotation counts describe each complete accepted output. For fresh artifacts, run `node scripts/compare.mjs --shared results/baseline.json results/structured.json`.
