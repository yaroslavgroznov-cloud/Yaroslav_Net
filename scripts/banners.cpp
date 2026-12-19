// Offline fabric renderer. All coordinates refer to the House hall at 1200x515.
// The three flags share a breeze, but respond at different rates and directions.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstring>
using namespace std;
constexpr int W=1920,H=824;
constexpr double scale=1.6, tau=6.283185307179586;
unsigned char image[H][W][3], out[H][W][3];
double ease(double a){a=clamp(a,0.,1.);return a*a*(3-2*a);}
struct Point { double x,y,z,u,v,light; };
struct Panel { int x,y,w,h; };
constexpr Panel flags[]={{580,99,488,412},{98,72,232,376},{945,354,180,164}};
Point surface(int k,double x,double y,double t){
    double gust=.80+.16*sin(2*t-.004*x)+.08*sin(3*t+.3);
    double u,v,mask,z,dx,dy;
    if(k==0){
        u=(x-590)/454;
        v=(y-123)/365;
        double top=121+6*u+75*u*(1-u);
        double bottom=490+6*sin(3.14*u);
        double right=1057-8*v;
        // The spear, cord, foreground staff and its pennant are in front.
        mask=ease((x-589)/58)*ease((right+13-x)/15)*ease((y-top+14)/19)
            *ease((bottom+12-y)/15);
        mask*=1-ease((x-940)/22)*ease((y-332)/22);
        mask*=1-ease((x-950)/25)*ease((y-(344-.74*(x-987)))/14)*ease((355-y)/15);
        double phase=9*u+2.1*v-4*t+.39*sin(2*t);
        z=gust*pow(max(u,0.),.83)*(14*sin(phase)+5*sin(16*u-4*v-6*t+.6)+
            2.6*sin(26*u+5*v-9*t)+4*sin(4*v-3*t));
        dx=u*gust*(3.6*sin(phase+.9)+1.55*sin(7*u+3*v-3*t)-1.8);
        dy=u*gust*(5.6*sin(phase-.7)+2.6*sin(5*u-2*t+1.5)+1.1*sin(19*u-7*t+v));
    }else if(k==1){
        u=(x-112)/203; v=max(0.,(y-87)/348);
        double shield=406+.46*abs(x-210);
        mask=ease((x-100)/16)*ease((328-x)/16)*ease((y-88)/54)
            *ease((min(shield,410+.74*min(x-112,315-x))+7-y)/16)*ease((shield-y)/11);
        double phase=5*u+6*v-3*t+.7;
        z=v*gust*(8*sin(phase)+3*sin(14*u+3*v-5*t)+4*cos(6*v-2*t));
        dx=v*gust*(4.6*sin(3*t-3*v)+1.5*sin(phase+1));
        dy=v*gust*(2.6*sin(phase)+1.2*cos(12*u-5*t));
    }else{
        v=max(0.,(y-367)/155);
        u=(x-989+30*v)/122;
        mask=ease((y-369)/34)*ease((u+.075)/.11)*ease((1.074-u)/.11);
        double phase=5*u+3*v-5*t+1.3;
        z=v*gust*(5.5*sin(phase)+2.4*sin(8*u+5*v-7*t));
        dx=v*gust*(4.4*sin(4*t-2*v+.7)+1.5*cos(phase));
        dy=v*gust*(1.7*sin(phase-.5)+1.1*cos(4*u-4*t));
    }
    // Perspective projection of the free fabric. Pin the surrounding stone.
    z*=mask;
    double perspective=1600/(1600-z);
    return {(600+(x-600+dx*mask)*perspective)*scale,
            (258+(y-258+dy*mask)*perspective)*scale,z*scale,x*scale,y*scale,1};
}
void triangle(Point a,Point b,Point c){
    double dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y;
    double det=dx*ey-dy*ex;
    if(det<.001)return;
    int left=max(0,int(ceil(min({a.x,b.x,c.x})))),right=min(W-1,int(max({a.x,b.x,c.x})));
    int top=max(0,int(ceil(min({a.y,b.y,c.y})))),bottom=min(H-1,int(max({a.y,b.y,c.y})));
    for(int y=top;y<=bottom;++y)for(int x=left;x<=right;++x){
        double r=((x-a.x)*ey-(y-a.y)*ex)/det, s=((y-a.y)*dx-(x-a.x)*dy)/det;
        if(r<-.00001||s<-.00001||r+s>1.00001)continue;
        double u=clamp(a.u+r*(b.u-a.u)+s*(c.u-a.u),0.,W-1.001);
        double v=clamp(a.v+r*(b.v-a.v)+s*(c.v-a.v),0.,H-1.001);
        double light=a.light+r*(b.light-a.light)+s*(c.light-a.light);
        int i=int(u),j=int(v);
        for(int ch=0;ch<3;ch++){
            double p=image[j][i][ch]*(1-u+i)+image[j][i+1][ch]*(u-i);
            double q=image[j+1][i][ch]*(1-u+i)+image[j+1][i+1][ch]*(u-i);
            out[y][x][ch]=clamp(int((p+(q-p)*(v-j))*light+.5),0,255);
        }
    }
}
void draw(int k,double t){
    auto [x,y,w,h]=flags[k];
    constexpr int step=4;
    Point grid[110][128];
    int m=w/step,n=h/step;
    for(int j=0;j<=n;j++)for(int i=0;i<=m;i++){
        auto &p=grid[j][i];
        p=surface(k,x+i*step,y+j*step,t);
        if(p.z==0)continue;
        // Local surface normal, warm grazing light from the left, soft fill.
        double dzdx=(surface(k,x+i*step+1,y+j*step,t).z-surface(k,x+i*step-1,y+j*step,t).z)/(2*scale);
        double dzdy=(surface(k,x+i*step,y+j*step+1,t).z-surface(k,x+i*step,y+j*step-1,t).z)/(2*scale);
        double diffuse=(1+.94*dzdx+.32*dzdy)/sqrt(1+dzdx*dzdx+dzdy*dzdy);
        p.light=clamp(.53+.47*diffuse,.80,1.17);
    }
    for(int j=0;j<n;j++)for(int i=0;i<m;i++){
        auto a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i],d=grid[j+1][i+1];
        if(a.z==0&&b.z==0&&c.z==0&&d.z==0)continue;
        triangle(a,b,c);triangle(c,b,d);
    }
}
#include "fire.hpp"
int main(){
    if(fread(image,1,sizeof image,stdin)!=sizeof image)return 1;
    prepareFire();
    for(int f=0;f<480;f++){
        memcpy(out,image,sizeof image);
        for(int k=0;k<3;k++)draw(k,tau*f/480);
        for(int k=0;k<3;k++)fire(k,tau*f/480);
        if(fwrite(out,1,sizeof out,stdout)!=sizeof out)return 2;
    }
}
