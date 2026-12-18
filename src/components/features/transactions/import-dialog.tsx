"use client";

import { AlertTriangle, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { localizeCategoryName } from "@/i18n/category-names";
import { useToastMessage } from "@/i18n/use-toast-message";
import { formatDate } from "@/lib/dates";
import {
  buildRows,
  canImport,
  detectDateOrder,
  findHeaderRow,
  guessColumns,
  IMPORT_FIELDS,
  MAX_IMPORT_ROWS,
  needsTypeRule,
  SAMPLE_CSV,
  type Cell,
  type ColumnMapping,
  type DateOrder,
  type ImportField,
  type TypeRule,
} from "@/lib/import/parse";
import { formatMoney, toMinorUnits } from "@/lib/money";
import { importTransactions } from "@/server/actions/import";

type ParsedFile = { name: string; headers: Cell[]; rows: Cell[][]; firstLine: number };
type FileError = "unsupported" | "xls" | "empty" | "tooMany" | "unreadable";

const REQUIRED: ImportField[] = ["date", "description"];
const NONE = "none";

async function readFile(file: File): Promise<Cell[][]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".csv") || name.endsWith(".txt") || file.type === "text/csv") {
    const Papa = (await import("papaparse")).default;
    return new Promise((resolve, reject) =>
      Papa.parse<string[]>(file, {
        skipEmptyLines: "greedy",
        complete: (result) => resolve(result.data),
        error: reject,
      }),
    );
  }
  const { readSheet } = await import("read-excel-file/browser");
  return (await readSheet(file)) as Cell[][];
}

function fileProblem(file: File): FileError | null {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xls")) return "xls";
  if (![".csv", ".txt", ".xlsx"].some((ext) => name.endsWith(ext))) return "unsupported";
  return null;
}

export function ImportDialog({ currency }: { currency: string }) {
  const t = useTranslations("import");
  const tc = useTranslations("common");
  const locale = useLocale();
  const toastMessage = useToastMessage();
  const inputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [reading, setReading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<FileError | null>(null);
  const [file, setFile] = useState<ParsedFile | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [dateOrder, setDateOrder] = useState<DateOrder>("dmy");
  const [dateAmbiguous, setDateAmbiguous] = useState(false);
  const [typeRule, setTypeRule] = useState<TypeRule>("sign");
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [pending, startTransition] = useTransition();

  const reset = () => {
    setFile(null);
    setMapping(null);
    setError(null);
    setTypeRule("sign");
    setSkipDuplicates(true);
  };

  const load = async (picked: File | undefined) => {
    if (!picked) return;
    reset();
    const problem = fileProblem(picked);
    if (problem) return setError(problem);
    setReading(true);
    try {
      const all = await readFile(picked);
      const headerIndex = findHeaderRow(all);
      const headers = all[headerIndex] ?? [];
      const rows = all.slice(headerIndex + 1);
      if (rows.length === 0) return setError("empty");
      if (rows.length > MAX_IMPORT_ROWS) return setError("tooMany");
      const guessed = guessColumns(headers);
      const order =
        guessed.date === -1 ? "ambiguous" : detectDateOrder(rows.map((r) => r[guessed.date]));
      setDateAmbiguous(order === "ambiguous");
      setDateOrder(order === "mdy" ? "mdy" : "dmy");
      setMapping(guessed);
      setFile({ name: picked.name, headers, rows, firstLine: headerIndex + 2 });
    } catch {
      setError("unreadable");
    } finally {
      setReading(false);
    }
  };

  const result = useMemo(() => {
    if (!file || !mapping || !canImport(mapping)) return null;
    return buildRows(file.rows, mapping, { dateOrder, typeRule, firstLine: file.firstLine });
  }, [file, mapping, dateOrder, typeRule]);

  const columnCount = file
    ? Math.max(file.headers.length, ...file.rows.slice(0, 50).map((r) => r.length))
    : 0;
  const columnLabel = (i: number) => {
    const title = String(file?.headers[i] ?? "").trim();
    return title || t("column", { number: i + 1 });
  };

  const submit = () =>
    startTransition(async () => {
      if (!result || result.rows.length === 0) return;
      const response = await importTransactions({ rows: result.rows, skipDuplicates });
      if (!response.ok) {
        toast.error(toastMessage(response.error));
        return;
      }
      toast.success(toastMessage(response.message, response.values));
      setOpen(false);
      reset();
    });

  const sampleHref = `data:text/csv;charset=utf-8,${encodeURIComponent(`\uFEFF${SAMPLE_CSV}`)}`;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline">
          <Upload /> {t("button")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <input
          ref={inputRef}
          type="file"
          accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            void load(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {!file ? (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void load(e.dataTransfer.files?.[0]);
              }}
              disabled={reading}
              className={cn(
                "flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                dragging && "border-primary bg-primary/5",
              )}
            >
              <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                {reading ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : (
                  <Upload className="size-5" />
                )}
              </span>
              <span className="text-sm font-medium">{reading ? t("reading") : t("drop")}</span>
              <span className="text-xs text-muted-foreground">{t("formats")}</span>
            </button>
            {error ? (
              <p className="flex items-start gap-2 text-sm text-negative" role="alert">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {t(`errors.${error}`)}
              </p>
            ) : null}
            <a
              href={sampleHref}
              download="ledgerly-sample.csv"
              className="inline-block text-sm font-medium text-primary hover:underline"
            >
              {t("sample")}
            </a>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
              <FileSpreadsheet className="size-5 shrink-0 text-primary" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium" dir="auto">
                  {file.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("rowsInFile", { count: file.rows.length })}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => inputRef.current?.click()}>
                {t("change")}
              </Button>
            </div>

            <section className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold">{t("columns")}</h3>
                <p className="text-sm text-muted-foreground">{t("columnsHint")}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {IMPORT_FIELDS.map((field) => (
                  <Field key={field} className="gap-1.5">
                    <FieldLabel htmlFor={`map-${field}`} className="text-xs">
                      {t(`fields.${field}`)}
                      {REQUIRED.includes(field) ? (
                        <span className="font-normal text-muted-foreground">
                          {" "}
                          · {t("required")}
                        </span>
                      ) : null}
                    </FieldLabel>
                    <Select
                      value={mapping![field] === -1 ? NONE : String(mapping![field])}
                      onValueChange={(v) =>
                        setMapping((m) => ({ ...m!, [field]: v === NONE ? -1 : Number(v) }))
                      }
                    >
                      <SelectTrigger id={`map-${field}`} className="w-full" size="sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent position="popper" className="max-h-72">
                        <SelectItem value={NONE}>
                          <span className="text-muted-foreground">{t("notInFile")}</span>
                        </SelectItem>
                        {Array.from({ length: columnCount }, (_, i) => (
                          <SelectItem key={i} value={String(i)}>
                            <span dir="auto">{columnLabel(i)}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                ))}
              </div>

              {needsTypeRule(mapping!) || dateAmbiguous ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {needsTypeRule(mapping!) ? (
                    <Field className="gap-1.5">
                      <FieldLabel htmlFor="type-rule" className="text-xs">
                        {t("typeRule")}
                      </FieldLabel>
                      <Select value={typeRule} onValueChange={(v) => setTypeRule(v as TypeRule)}>
                        <SelectTrigger id="type-rule" className="w-full" size="sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper">
                          {(["sign", "expense", "income"] as const).map((rule) => (
                            <SelectItem key={rule} value={rule}>
                              {t(`typeRules.${rule}`)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  ) : null}
                  {dateAmbiguous ? (
                    <Field className="gap-1.5">
                      <FieldLabel htmlFor="date-order" className="text-xs">
                        {t("dateOrder")}
                      </FieldLabel>
                      <Select value={dateOrder} onValueChange={(v) => setDateOrder(v as DateOrder)}>
                        <SelectTrigger id="date-order" className="w-full" size="sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper">
                          {(["dmy", "mdy"] as const).map((order) => (
                            <SelectItem key={order} value={order}>
                              {t(`dateOrders.${order}`)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  ) : null}
                </div>
              ) : null}
            </section>

            {!result ? (
              <p className="flex items-start gap-2 text-sm text-muted-foreground" role="status">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {t("missingColumns")}
              </p>
            ) : (
              <section className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold">{t("preview")}</h3>
                  <p className="text-sm">
                    <span className="font-medium">{t("ready", { count: result.rows.length })}</span>
                    {result.errors.length > 0 ? (
                      <span className="text-muted-foreground">
                        {" · "}
                        {t("skippedRows", { count: result.errors.length })}
                      </span>
                    ) : null}
                  </p>
                </div>

                {result.rows.length > 0 ? (
                  <div className="overflow-hidden rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="ps-3">{t("fields.date")}</TableHead>
                          <TableHead>{t("fields.description")}</TableHead>
                          <TableHead className="hidden sm:table-cell">
                            {t("fields.category")}
                          </TableHead>
                          <TableHead className="pe-3 text-end">{t("fields.amount")}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {result.rows.slice(0, 5).map((row, i) => (
                          <TableRow key={i}>
                            <TableCell className="ps-3 whitespace-nowrap text-muted-foreground">
                              {formatDate(row.date, locale)}
                            </TableCell>
                            <TableCell className="max-w-48 truncate" dir="auto">
                              {row.description}
                            </TableCell>
                            <TableCell className="hidden max-w-36 truncate text-muted-foreground sm:table-cell">
                              {row.category ? localizeCategoryName(row.category, locale) : "—"}
                            </TableCell>
                            <TableCell
                              className={cn(
                                "tabular pe-3 text-end whitespace-nowrap",
                                row.type === "income" && "text-positive",
                              )}
                            >
                              {formatMoney(
                                toMinorUnits(row.amount.toFixed(3)) *
                                  (row.type === "income" ? 1 : -1),
                                currency,
                                { signed: true, locale },
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : null}

                {result.errors.length > 0 ? (
                  <ul className="space-y-0.5 text-xs text-muted-foreground">
                    {result.errors.slice(0, 3).map((e) => (
                      <li key={e.line}>{t("errorLine", { line: e.line, reason: e.reason })}</li>
                    ))}
                    {result.errors.length > 3 ? (
                      <li>{t("moreErrors", { count: result.errors.length - 3 })}</li>
                    ) : null}
                  </ul>
                ) : null}

                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={skipDuplicates}
                    onChange={(e) => setSkipDuplicates(e.target.checked)}
                  />
                  {t("skipDuplicates")}
                </label>
                {mapping!.category !== -1 ? (
                  <p className="text-xs text-muted-foreground">{t("newCategoriesHint")}</p>
                ) : null}
              </section>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {tc("cancel")}
          </Button>
          {file ? (
            <Button onClick={submit} disabled={pending || !result || result.rows.length === 0}>
              {pending ? <Loader2 className="animate-spin" /> : <Upload />}
              {pending ? t("importing") : t("import", { count: result?.rows.length ?? 0 })}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
