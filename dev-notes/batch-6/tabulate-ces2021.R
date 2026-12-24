# Research-only national descriptive tabulation of CES 2021 spending items.
# Requires R and haven. No respondent data or identifiers are written.
# Before use, verify release/version and terms of use; keep the input outside public Git.
# Run: Rscript tabulate-ces2021.R /private/path/official-ces2021.dta /private/path/aggregates.csv
args <- commandArgs(trailingOnly = TRUE)
if (length(args) != 2L || !file.exists(args[1])) stop("Provide the official DTA file and aggregate CSV output path.")
if (!requireNamespace("haven", quietly = TRUE)) stop("Install the haven package first.")
questions <- c("cps21_spend_educ", "cps21_spend_env", "cps21_spend_defence",
               "cps21_spend_imm_min", "cps21_spend_rec_indi", "cps21_spend_afford_h",
               "cps21_spend_nation_c")
weights <- c("cps21_weight_general_all", "cps21_weight_general_restricted")
d <- haven::read_dta(args[1])
missing_columns <- setdiff(c(questions, weights), names(d))
if (length(missing_columns)) stop(paste("Missing columns:", paste(missing_columns, collapse = ", ")))
if (nrow(d) != 20968L) stop("Unexpected row count; confirm the exact dataset release before proceeding.")
numeric_column <- function(x) {
  if (!is.numeric(x)) stop("Expected numeric coded variable in original DTA.")
  as.numeric(x)
}
tabulate_item <- function(response, w, question, weight_name) {
  if (length(response) != length(w)) stop("Input length mismatch.")
  if (any(!is.na(response) & !response %in% 1:4)) stop(paste("Unexpected response code:", question))
  if (any(!is.na(w) & (!is.finite(w) | w < 0))) stop(paste("Invalid weights:", weight_name))
  weighted <- is.finite(w) & w > 0
  valid <- weighted & !is.na(response)
  n_valid <- sum(valid)
  if (n_valid < 100L) stop(paste("Insufficient valid observations:", question))
  denominator <- sum(w[valid])
  n_eff <- denominator^2 / sum(w[valid]^2)
  if (!is.finite(n_eff) || n_eff < 100) stop(paste("Insufficient effective sample:", question))
  n_category <- vapply(1:4, function(code) sum(valid & response == code, na.rm=TRUE), integer(1))
  category_weight <- vapply(1:4, function(code) sum(w[valid & response == code], na.rm=TRUE), numeric(1))
  shares <- 100 * category_weight / denominator
  if (abs(sum(shares)-100) > 1e-8 || sum(n_category) != n_valid) stop("Shares or count do not reconcile.")
  data.frame(
    question_id = question, weight_variable = weight_name, response_code = 1:4,
    response_label = c("less", "same", "more", "dontKnowOrPreferNotToAnswer"),
    sample_rows = length(response), n_positive_weight = sum(weighted),
    n_excluded_weight = sum(!weighted), n_missing_among_positive_weight = sum(weighted & is.na(response)),
    n_valid = n_valid, n_category = n_category, weighted_denominator = denominator,
    weighted_category_total = category_weight, weighted_percent = shares,
    kish_effective_n = n_eff, stringsAsFactors=FALSE
  )
}
out <- do.call(rbind, lapply(weights, function(weight_name) {
  w <- numeric_column(d[[weight_name]])
  do.call(rbind, lapply(questions, function(question) {
    tabulate_item(numeric_column(d[[question]]), w, question, weight_name)
  }))
}))
write.csv(out, args[2], row.names=FALSE, na="")
# Do not report a conventional probability-sample margin of error:
# the online quota panel is not a probability sample. Verify published scope (ten provinces).
# Code 4 is retained in the denominator; actual missing responses are excluded and counted.
# The restricted-weight estimate is a sensitivity check; do not pool both weighting schemes.
# The justice/law embedded wording item is deliberately excluded.
