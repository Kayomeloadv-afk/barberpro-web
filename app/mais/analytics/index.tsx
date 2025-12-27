import { useState, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Platform,
  Dimensions,
} from "react-native";
import { Stack, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import {
  generateConversionReport,
  getTrackedLinks,
  getCampaigns,
  SOURCE_NAMES,
  SOURCE_COLORS,
} from "@/lib/analytics";
import { ConversionReport, TrackedLink, MarketingCampaign, BookingSource } from "@/types";

type Period = "7d" | "30d" | "90d";

const formatCurrency = (value: number): string => {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
};

const formatPercent = (value: number): string => {
  return `${value.toFixed(1)}%`;
};

export default function AnalyticsDashboardScreen() {
  const colors = useColors();
  const router = useRouter();
  const screenWidth = Dimensions.get("window").width;

  const [period, setPeriod] = useState<Period>("30d");
  const [report, setReport] = useState<ConversionReport | null>(null);
  const [links, setLinks] = useState<TrackedLink[]>([]);
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Calculate date range based on period
  const dateRange = useMemo(() => {
    const end = new Date();
    const start = new Date();
    
    switch (period) {
      case "7d":
        start.setDate(end.getDate() - 7);
        break;
      case "30d":
        start.setDate(end.getDate() - 30);
        break;
      case "90d":
        start.setDate(end.getDate() - 90);
        break;
    }

    return {
      start: start.toISOString().split("T")[0],
      end: end.toISOString().split("T")[0],
    };
  }, [period]);

  // Load data
  const loadData = useCallback(async () => {
    try {
      const [reportData, linksData, campaignsData] = await Promise.all([
        generateConversionReport(dateRange.start, dateRange.end),
        getTrackedLinks(),
        getCampaigns(),
      ]);

      setReport(reportData);
      setLinks(linksData);
      setCampaigns(campaignsData);
    } catch (error) {
      console.error("Erro ao carregar dados de analytics:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [dateRange]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const handlePeriodChange = (newPeriod: Period) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setPeriod(newPeriod);
    setLoading(true);
  };

  // Render metric card
  const renderMetricCard = (
    title: string,
    value: string | number,
    subtitle?: string,
    icon?: string,
    color?: string
  ) => (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.surface,
        borderRadius: 12,
        padding: 16,
        minWidth: (screenWidth - 48) / 2 - 8,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
        {icon && (
          <IconSymbol
            name={icon as any}
            size={20}
            color={color || colors.primary}
            style={{ marginRight: 8 }}
          />
        )}
        <Text style={{ fontSize: 12, color: colors.muted }}>{title}</Text>
      </View>
      <Text style={{ fontSize: 24, fontWeight: "700", color: colors.foreground }}>
        {value}
      </Text>
      {subtitle && (
        <Text style={{ fontSize: 12, color: colors.muted, marginTop: 4 }}>
          {subtitle}
        </Text>
      )}
    </View>
  );

  // Render source row
  const renderSourceRow = (
    source: BookingSource,
    conversions: number,
    revenue: number,
    rate: number,
    trend: "up" | "down" | "stable",
    percentChange: number
  ) => (
    <View
      key={source}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      }}
    >
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: SOURCE_COLORS[source],
          marginRight: 12,
        }}
      />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: "500", color: colors.foreground }}>
          {SOURCE_NAMES[source]}
        </Text>
        <Text style={{ fontSize: 12, color: colors.muted }}>
          {conversions} conversões
        </Text>
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Text style={{ fontSize: 14, fontWeight: "600", color: colors.foreground }}>
          {formatCurrency(revenue)}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <IconSymbol
            name={trend === "up" ? "chart.line.uptrend.xyaxis" : trend === "down" ? "chart.line.downtrend.xyaxis" : "chart.xyaxis.line"}
            size={12}
            color={trend === "up" ? colors.success : trend === "down" ? colors.error : colors.muted}
            style={{ marginRight: 4 }}
          />
          <Text
            style={{
              fontSize: 12,
              color: trend === "up" ? colors.success : trend === "down" ? colors.error : colors.muted,
            }}
          >
            {percentChange > 0 ? "+" : ""}{percentChange}%
          </Text>
        </View>
      </View>
    </View>
  );

  if (loading && !report) {
    return (
      <ScreenContainer>
        <Stack.Screen
          options={{
            title: "Analytics",
            headerShown: true,
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.foreground,
            headerLeft: () => (
              <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
                <IconSymbol name="chevron.left" size={24} color={colors.foreground} />
              </TouchableOpacity>
            ),
          }}
        />
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text style={{ color: colors.muted }}>Carregando dados...</Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Stack.Screen
        options={{
          title: "Analytics",
          headerShown: true,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 16 }}>
              <IconSymbol name="chevron.left" size={24} color={colors.foreground} />
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Period Selector */}
        <View
          style={{
            flexDirection: "row",
            backgroundColor: colors.surface,
            borderRadius: 8,
            padding: 4,
            marginBottom: 16,
          }}
        >
          {(["7d", "30d", "90d"] as Period[]).map((p) => (
            <TouchableOpacity
              key={p}
              onPress={() => handlePeriodChange(p)}
              style={{
                flex: 1,
                paddingVertical: 8,
                borderRadius: 6,
                backgroundColor: period === p ? colors.primary : "transparent",
              }}
            >
              <Text
                style={{
                  textAlign: "center",
                  fontSize: 14,
                  fontWeight: "500",
                  color: period === p ? colors.background : colors.muted,
                }}
              >
                {p === "7d" ? "7 dias" : p === "30d" ? "30 dias" : "90 dias"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Overview Metrics */}
        <Text
          style={{
            fontSize: 18,
            fontWeight: "600",
            color: colors.foreground,
            marginBottom: 12,
          }}
        >
          Visão Geral
        </Text>

        <View style={{ flexDirection: "row", gap: 12, marginBottom: 12 }}>
          {renderMetricCard(
            "Visitas",
            report?.overall.totalVisits || 0,
            `${report?.overall.uniqueVisitors || 0} únicos`,
            "eye.fill"
          )}
          {renderMetricCard(
            "Conversões",
            report?.overall.bookingsCompleted || 0,
            `${formatPercent(report?.overall.conversionRate || 0)} taxa`,
            "checkmark.circle.fill",
            colors.success
          )}
        </View>

        <View style={{ flexDirection: "row", gap: 12, marginBottom: 24 }}>
          {renderMetricCard(
            "Receita",
            formatCurrency(report?.overall.revenueGenerated || 0),
            undefined,
            "dollarsign.circle.fill",
            colors.success
          )}
          {renderMetricCard(
            "Tempo Médio",
            `${report?.overall.averageTimeToConvert || 0}min`,
            "até conversão",
            "clock.fill"
          )}
        </View>

        {/* Conversion by Source */}
        <Text
          style={{
            fontSize: 18,
            fontWeight: "600",
            color: colors.foreground,
            marginBottom: 12,
          }}
        >
          Conversões por Fonte
        </Text>

        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 16,
            marginBottom: 24,
          }}
        >
          {report?.bySource
            .filter((s) => s.metrics.bookingsCompleted > 0 || s.metrics.totalVisits > 0)
            .map((source) =>
              renderSourceRow(
                source.source,
                source.metrics.bookingsCompleted,
                source.metrics.revenueGenerated,
                source.metrics.conversionRate,
                source.trend,
                source.percentChange
              )
            )}

          {(!report?.bySource || report.bySource.every((s) => s.metrics.totalVisits === 0)) && (
            <View style={{ alignItems: "center", paddingVertical: 24 }}>
              <IconSymbol name="chart.bar.fill" size={48} color={colors.muted} />
              <Text style={{ color: colors.muted, marginTop: 12, textAlign: "center" }}>
                Nenhum dado de conversão ainda.{"\n"}
                Compartilhe links para começar a rastrear!
              </Text>
            </View>
          )}
        </View>

        {/* Top Referrers */}
        {report?.topReferrers && report.topReferrers.length > 0 && (
          <>
            <Text
              style={{
                fontSize: 18,
                fontWeight: "600",
                color: colors.foreground,
                marginBottom: 12,
              }}
            >
              Top Indicadores
            </Text>

            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 12,
                padding: 16,
                marginBottom: 24,
              }}
            >
              {report.topReferrers.slice(0, 5).map((referrer, index) => (
                <View
                  key={referrer.clientId}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingVertical: 12,
                    borderBottomWidth: index < report.topReferrers.length - 1 ? 1 : 0,
                    borderBottomColor: colors.border,
                  }}
                >
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      backgroundColor: colors.primary,
                      justifyContent: "center",
                      alignItems: "center",
                      marginRight: 12,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "600", color: colors.background }}>
                      {index + 1}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: "500", color: colors.foreground }}>
                      {referrer.clientName}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.muted }}>
                      {referrer.conversions} indicações
                    </Text>
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: "600", color: colors.success }}>
                    {formatCurrency(referrer.revenue)}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}

        {/* Active Links */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <Text style={{ fontSize: 18, fontWeight: "600", color: colors.foreground }}>
            Links Ativos
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/mais/analytics/links" as any)}
            style={{ flexDirection: "row", alignItems: "center" }}
          >
            <Text style={{ fontSize: 14, color: colors.primary, marginRight: 4 }}>
              Ver todos
            </Text>
            <IconSymbol name="chevron.right" size={16} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 12,
            padding: 16,
            marginBottom: 24,
          }}
        >
          {links.filter((l) => l.isActive).slice(0, 3).map((link, index) => (
            <View
              key={link.id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 12,
                borderBottomWidth: index < 2 ? 1 : 0,
                borderBottomColor: colors.border,
              }}
            >
              <IconSymbol name="link" size={20} color={colors.primary} style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "500", color: colors.foreground }}>
                  {link.name}
                </Text>
                <Text style={{ fontSize: 12, color: colors.muted }}>
                  {link.clicks} cliques • {link.conversions} conversões
                </Text>
              </View>
              <Text style={{ fontSize: 14, fontWeight: "600", color: colors.success }}>
                {formatCurrency(link.revenue)}
              </Text>
            </View>
          ))}

          {links.filter((l) => l.isActive).length === 0 && (
            <View style={{ alignItems: "center", paddingVertical: 24 }}>
              <IconSymbol name="link" size={48} color={colors.muted} />
              <Text style={{ color: colors.muted, marginTop: 12, textAlign: "center" }}>
                Nenhum link criado ainda.
              </Text>
              <TouchableOpacity
                onPress={() => router.push("/mais/analytics/novo-link" as any)}
                style={{
                  marginTop: 16,
                  backgroundColor: colors.primary,
                  paddingHorizontal: 20,
                  paddingVertical: 10,
                  borderRadius: 8,
                }}
              >
                <Text style={{ color: colors.background, fontWeight: "600" }}>
                  Criar Link
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Quick Actions */}
        <Text
          style={{
            fontSize: 18,
            fontWeight: "600",
            color: colors.foreground,
            marginBottom: 12,
          }}
        >
          Ações Rápidas
        </Text>

        <View style={{ gap: 12, marginBottom: 32 }}>
          <TouchableOpacity
            onPress={() => router.push("/mais/analytics/novo-link" as any)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: colors.surface,
              borderRadius: 12,
              padding: 16,
            }}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.primary + "20",
                justifyContent: "center",
                alignItems: "center",
                marginRight: 12,
              }}
            >
              <IconSymbol name="link" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: "500", color: colors.foreground }}>
                Criar Link Rastreável
              </Text>
              <Text style={{ fontSize: 12, color: colors.muted }}>
                Gere links para rastrear conversões
              </Text>
            </View>
            <IconSymbol name="chevron.right" size={20} color={colors.muted} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push("/mais/analytics/campanhas" as any)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: colors.surface,
              borderRadius: 12,
              padding: 16,
            }}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.warning + "20",
                justifyContent: "center",
                alignItems: "center",
                marginRight: 12,
              }}
            >
              <IconSymbol name="megaphone.fill" size={20} color={colors.warning} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: "500", color: colors.foreground }}>
                Gerenciar Campanhas
              </Text>
              <Text style={{ fontSize: 12, color: colors.muted }}>
                Organize links por campanha
              </Text>
            </View>
            <IconSymbol name="chevron.right" size={20} color={colors.muted} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
