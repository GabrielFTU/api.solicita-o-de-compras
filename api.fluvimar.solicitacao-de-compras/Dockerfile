FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY fluvimar.solicitacao-de-compras.sln .
COPY api/PurchaseRequestApi.csproj api/
RUN dotnet restore api/PurchaseRequestApi.csproj

COPY api/ api/
RUN dotnet publish api/PurchaseRequestApi.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app

RUN adduser --disabled-password --gecos "" appuser && chown -R appuser /app
USER appuser

COPY --from=build /app/publish .

EXPOSE 8080
ENTRYPOINT ["dotnet", "PurchaseRequestApi.dll"]
