BEGIN {
  FS = ","
}

NR == 1 { next }

{
  idx = NR
  platform[idx] = $1
  e2e[idx] = $3 + 0
  p95[idx] = $4 + 0
  consensus[idx] = $5 + 0
  query[idx] = $6 + 0
  tps[idx] = $7 + 0
  success[idx] = $8 + 0
  err[idx] = $9 + 0
  n = idx

  if (idx == 2 || e2e[idx] < min_e2e) min_e2e = e2e[idx]
  if (idx == 2 || e2e[idx] > max_e2e) max_e2e = e2e[idx]
  if (idx == 2 || p95[idx] < min_p95) min_p95 = p95[idx]
  if (idx == 2 || p95[idx] > max_p95) max_p95 = p95[idx]
  if (idx == 2 || query[idx] < min_query) min_query = query[idx]
  if (idx == 2 || query[idx] > max_query) max_query = query[idx]
  if (idx == 2 || tps[idx] < min_tps) min_tps = tps[idx]
  if (idx == 2 || tps[idx] > max_tps) max_tps = tps[idx]
}

END {
  de2e = max_e2e - min_e2e
  dp95 = max_p95 - min_p95
  dquery = max_query - min_query
  dtps = max_tps - min_tps

  if (de2e == 0) de2e = 1
  if (dp95 == 0) dp95 = 1
  if (dquery == 0) dquery = 1
  if (dtps == 0) dtps = 1

  print "platform,composite_score,rank,avg_e2e_ms,avg_e2e_p95_ms,avg_consensus_ms,avg_query_ms,avg_tps,avg_success_pct,avg_error_pct"

  # Weights: 40% e2e latency, 20% p95 latency, 10% query latency, 30% throughput.
  for (i = 2; i <= n; i++) {
    e2e_score = (max_e2e - e2e[i]) / de2e
    p95_score = (max_p95 - p95[i]) / dp95
    query_score = (max_query - query[i]) / dquery
    tps_score = (tps[i] - min_tps) / dtps

    score = 0.40 * e2e_score + 0.20 * p95_score + 0.10 * query_score + 0.30 * tps_score

    printf "%s,%.6f,0,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f\n", platform[i], score, e2e[i], p95[i], consensus[i], query[i], tps[i], success[i], err[i]
  }
}

