BEGIN {
  FS = ","
}

NR == 1 { next }

{
  p = $2
  c[p]++
  e2e_sum[p] += $4
  e2e_p95_sum[p] += $5
  consensus_sum[p] += $6
  query_sum[p] += $7
  tps_sum[p] += $8
  success_sum[p] += $9
  error_sum[p] += $10

  if (c[p] == 1 || $4 < e2e_min[p]) e2e_min[p] = $4
  if (c[p] == 1 || $4 > e2e_max[p]) e2e_max[p] = $4
  if (c[p] == 1 || $8 > tps_max[p]) tps_max[p] = $8
}

END {
  print "platform,runs,avg_e2e_ms,avg_e2e_p95_ms,avg_consensus_ms,avg_query_ms,avg_tps,avg_success_pct,avg_error_pct,best_e2e_ms,worst_e2e_ms,best_tps"
  for (p in c) {
    printf "%s,%d,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f,%.3f\n", p, c[p], e2e_sum[p] / c[p], e2e_p95_sum[p] / c[p], consensus_sum[p] / c[p], query_sum[p] / c[p], tps_sum[p] / c[p], success_sum[p] / c[p], error_sum[p] / c[p], e2e_min[p], e2e_max[p], tps_max[p]
  }
}

